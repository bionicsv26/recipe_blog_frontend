import apiClient from "./client";
import type { LoginDto, RegisterDto, AuthResponse } from "@/types/auth.types";
import type {
  ChangePasswordFormValues,
  ForgotPasswordFormValues,
} from "@/validation/auth.schema";

export type ChangePasswordPayload = Omit<
  ChangePasswordFormValues,
  "confirmPassword"
>;

export const authApi = {
  login: async (dto: LoginDto): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>("/auth/login", dto);
    return response.data;
  },

  register: async (dto: RegisterDto): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>("/auth/register", dto);
    return response.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post("/auth/logout");
  },

  /**
   * Обновление access-токена. Refresh берётся из httpOnly cookie,
   * тело не нужно — withCredentials выставлен в клиенте.
   */
  refresh: async (): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>("/auth/refresh");
    return response.data;
  },

  forgotPassword: async (
    dto: ForgotPasswordFormValues,
  ): Promise<{
    message: string;
  }> => {
    const response = await apiClient.post<{
      message: string;
    }>("/auth/forgot-password", dto);
    return response.data;
  },

  resetPassword: async (
    token: string,
    newPassword: string,
  ): Promise<{
    message: string;
  }> => {
    const response = await apiClient.post<{
      message: string;
    }>("/auth/reset-password", {
      token,
      newPassword,
    });
    return response.data;
  },

  changePassword: async (dto: ChangePasswordPayload): Promise<void> => {
    await apiClient.post("/auth/change-password", dto);
  },
};
