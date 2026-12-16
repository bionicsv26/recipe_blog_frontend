import { ref } from "vue";

/**
 * Access-токен живёт только в памяти.
 *
 * Refresh — в httpOnly cookie (path=/auth), поэтому персистентность не нужна:
 * при старте приложения initAuth делает silent refresh и получает новый access.
 * localStorage не используем — токен был бы доступен любому скрипту (XSS).
 *
 * Единый реактивный источник: стор и axios-интерсептор читают одно значение,
 * поэтому обновление токена в интерсепторе сразу видно в UI.
 */
export const accessToken = ref<string | null>(null);

export const tokenStorage = {
  getAccessToken: (): string | null => accessToken.value,
  setAccessToken: (token: string): void => {
    accessToken.value = token;
  },
  clearTokens: (): void => {
    accessToken.value = null;
  },
};

// Миграция: до перехода на cookie-модель токены лежали в localStorage.
// Убираем следы, иначе старый refresh остался бы доступен скриптам.
localStorage.removeItem("access_token");
localStorage.removeItem("refresh_token");
