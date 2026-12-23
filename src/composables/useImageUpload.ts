import {ref} from 'vue';
import apiClient from '@/api/client';
import {validateImageFile, type FileValidationOptions} from '@/utils/file-validation';
import {runAction} from '@/api/error-reporting';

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
    const {isValid, error} = validateImageFile(file, options);
    if (!isValid) {
      uploadError.value = error;
      input.value = '';
      return null;
    }

    // 2. Формирование FormData
    const formData = new FormData();
    formData.append('file', file);

    const folder = options.folder || 'temp';

    const res = await runAction(
      () =>
        apiClient.post<{url: string}>('/uploads/image', formData, {
          params: {folder},
          headers: {'Content-Type': 'multipart/form-data'},
        }),
      {
        fallback: 'Ошибка загрузки изображения',
        channel: 'inline',
        loading: isUploading,
      },
    );

    // Сброс инпута нужен на обоих путях — иначе повторный выбор того же файла
    // не вызовет change.
    input.value = '';

    if (!res.ok) {
      uploadError.value = res.message;
      return null;
    }

    const {data} = res.data;
    return data.url;
  }

  return {
    isUploading,
    uploadError,
    uploadImageFromEvent,
  };
}
