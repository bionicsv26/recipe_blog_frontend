import apiClient from './client';
import type {UserProfile} from '@/types/auth.types';
import type {UpdateProfileFormValues} from '@/schemas/profile.schema';

export const userApi = {
  getProfile: async (): Promise<UserProfile> => {
    const response = await apiClient.get<UserProfile>('/users/me');
    return response.data;
  },

  updateProfile: async (
    dto: Partial<UpdateProfileFormValues> & {avatarUrl?: string | null},
  ): Promise<UserProfile> => {
    const response = await apiClient.patch<UserProfile>('/users/me', dto);
    return response.data;
  },
};
