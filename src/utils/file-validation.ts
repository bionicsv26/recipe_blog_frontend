export interface FileValidationOptions {
  maxSizeMb?: number;
  allowedTypes?: string[];
}

export function validateImageFile(
  file: File,
  options: FileValidationOptions = {},
): { isValid: boolean; error: string | null } {
  const {
    maxSizeMb = 5,
    allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  } = options;

  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: 'Поддерживаются только форматы JPEG, PNG, WEBP и AVIF',
    };
  }

  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      isValid: false,
      error: `Размер файла не должен превышать ${maxSizeMb} МБ`,
    };
  }

  return {isValid: true, error: null};
}