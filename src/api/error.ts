import {AxiosError} from 'axios';

/**
 * Извлекает человекочитаемое сообщение из ошибки API.
 *
 * NestJS при ошибке валидации отдаёт message: string[], а не строку.
 * Прямое `err.response?.data?.message` в этом случае возвращает массив,
 * который UI отрендерит как объект — поэтому нормализуем здесь, один раз.
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof AxiosError)) return fallback;

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return 'Сервер не ответил вовремя. Попробуйте ещё раз';
  }

  if (!error.response) {
    return 'Не удалось связаться с сервером. Проверьте подключение';
  }

  const data: unknown = error.response.data;
  if (data && typeof data === 'object' && 'message' in data) {
    const message = data.message;

    if (typeof message === 'string' && message.trim()) return message;

    if (Array.isArray(message)) {
      const first = message.find((m): m is string => typeof m === 'string' && m.trim().length > 0);
      if (first) return first;
    }
  }

  return fallback;
}

/** HTTP-статус без приведения к any — для ветвлений вроде 401/409. */
export function getErrorStatus(error: unknown): number | undefined {
  return error instanceof AxiosError ? error.response?.status : undefined;
}
