import apiClient from './client';
import type {
  LoginDto,
  RegisterDto,
  AuthResponse,
  UserProfile
} from '@/types/auth.types';

export const authApi = {
  login: async (dto: LoginDto): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', dto);
    return response.data;
  },

  register: async (dto: RegisterDto): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/register', dto);
    return response.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },

  getProfile: async (): Promise<UserProfile> => {
    const response = await apiClient.get<UserProfile>('/auth/me');
    return response.data;
  },

  forgotPassword: async (dto: ForgotPasswordFormValues): Promise<{
    message: string
  }> => {
    const response = await apiClient.post<{
      message: string
    }>('/auth/forgot-password', dto);
    return response.data;
  },

  resetPassword: async (token: string, newPassword: string): Promise<{
    message: string
  }> => {
    const response = await apiClient.post<{
      message: string
    }>('/auth/reset-password', {
      token,
      newPassword,
    });
    return response.data;
  },
};