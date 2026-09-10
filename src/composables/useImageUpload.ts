import { ref } from 'vue';
import apiClient from '@/api/client';
import {
  validateImageFile,
  type FileValidationOptions,
} from '@/utils/file-validation';

export type UploadFolder = 'temp' | 'recipes' | 'avatars' | 'reviews';

interface UploadOptions extends FileValidationOptions {
  folder?: UploadFolder;
}

export function useImageUpload() {
  const isUploading = ref(false);
  const uploadError = ref<string | null>(null);

  /**
   * Загружает файл изображения из HTML input события
   * @returns URL загруженного изображения или null при ошибке
   */
  async function uploadImageFromEvent(
    event: Event,
    options: UploadOptions = {},
  ): Promise<string | null> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return null;

    uploadError.value = null;

    // 1. Клиентская валидация (размер + MIME)
    const { isValid, error } = validateImageFile(file, options);
    if (!isValid) {
      uploadError.value = error;
      input.value = '';
      return null;
    }

    // 2. Формирование FormData
    const formData = new FormData();
    formData.append('file', file);

    const folder = options.folder || 'temp';
    isUploading.value = true;

    try {
      const response = await apiClient.post<{ url: string }>(
        '/uploads/image',
        formData,
        {
          params: { folder },
          headers: { 'Content-Type': 'multipart/form-data' },
        },
      );

      return response.data.url;
    } catch (err: any) {
      const message = err.response?.data?.message || 'Ошибка загрузки изображения';
      uploadError.value = Array.isArray(message) ? message[0] : message;
      return null;
    } finally {
      isUploading.value = false;
      input.value = ''; // Сброс инпута для повторного выбора того же файла
    }
  }

  return {
    isUploading,
    uploadError,
    uploadImageFromEvent,
  };
}