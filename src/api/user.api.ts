// import apiClient from './client';
// import type {UserProfile} from '@/types/auth.types';
// import type {UpdateProfileFormValues} from '@/validation/profile.schema';
//
// export interface UploadImageResponse {
//   url: string;
//   key: string;
//   width?: number;
//   height?: number;
// }
//
// export const userApi = {
//   getProfile: async (): Promise<UserProfile> => {
//     const response = await apiClient.get<UserProfile>('/users/me');
//     return response.data;
//   },
//
//   updateProfile: async (dto: UpdateProfileFormValues): Promise<UserProfile> => {
//     const response = await apiClient.patch<UserProfile>('/users/me', dto);
//     return response.data;
//   },
//
//   uploadAvatar: async (file: File): Promise<UploadImageResponse> => {
//     const formData = new FormData();
//     formData.append('file', file);
//     const response = await apiClient.post<UploadImageResponse>('/uploads/image', formData, {
//       headers: {
//         'Content-Type': 'multipart/form-data',
//       },
//     });
//     return response.data;
//   },
// };

import apiClient from './client';
import type {UserProfile} from '@/types/auth.types';
import type {UpdateProfileFormValues} from '@/validation/profile.schema';

export const userApi = {
  getProfile: async (): Promise<UserProfile> => {
    const response = await apiClient.get<UserProfile>('/users/me');
    return response.data;
  },

  updateProfile: async (
    dto: Partial<UpdateProfileFormValues> & { avatarUrl?: string | null },
  ): Promise<UserProfile> => {
    const response = await apiClient.patch<UserProfile>('/users/me', dto);
    return response.data;
  },
};