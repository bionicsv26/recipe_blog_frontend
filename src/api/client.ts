import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import { tokenStorage } from "@/utils/token";
import { router } from "@/router";

interface FailedRequestPromise {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}

const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
  // Refresh-токен в httpOnly cookie: без withCredentials браузер не отправит
  // его cross-origin (фронт :5173 → бэк :3000), и silent refresh невозможен
  withCredentials: true,
  // tagSlugs=a&tagSlugs=b вместо tagSlugs[]=a — иначе Express не соберёт массив
  paramsSerializer: { indexes: null },
});

let isRefreshing = false;
let failedQueue: FailedRequestPromise[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// 1. Request Interceptor — добавление Bearer Access Token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const accessToken = tokenStorage.getAccessToken();
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

// 2. Response Interceptor — перехват 401 и автоматический Refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (!error.response || error.response.status !== 401 || !originalRequest) {
      return Promise.reject(error);
    }

    // Если 401 пришел от самого запроса на рефреш или повторной попытки
    if (
      originalRequest.url?.includes("/auth/refresh") ||
      originalRequest._retry
    ) {
      tokenStorage.clearTokens();
      router.push({
        name: "login",
        query: { redirect: router.currentRoute.value.fullPath },
      });
      return Promise.reject(error);
    }

    // Если процесс обновления уже запущен другим параллельным запросом
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((newToken) => {
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }
          return apiClient(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Через apiClient: наследует withCredentials, cookie уйдёт автоматически.
      // Зацикливание исключено проверкой url выше — 401 от /auth/refresh
      // попадает в ветку с clearTokens и не запускает refresh повторно.
      const { data } = await apiClient.post<{ accessToken: string }>(
        "/auth/refresh",
      );
      const newAccessToken = data.accessToken;

      tokenStorage.setAccessToken(newAccessToken);
      processQueue(null, newAccessToken);

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      }

      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      tokenStorage.clearTokens();
      router.push({
        name: "login",
        query: { redirect: router.currentRoute.value.fullPath },
      });
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default apiClient;
