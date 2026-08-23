import apiClient from './client';
import type {UserProfile} from '@/types/auth.types';
import type {UpdateProfileFormValues} from '@/validation/profile.schema';

export const userApi = {
  updateProfile: async (dto: UpdateProfileFormValues): Promise<UserProfile> => {
    const response = await apiClient.patch<UserProfile>('/users/profile', dto);
    return response.data;
  },

  uploadAvatar: async (file: File): Promise<{ avatarUrl: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<{
      avatarUrl: string
    }>('/uploads/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};