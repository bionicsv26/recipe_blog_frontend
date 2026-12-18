/// <reference types="vite/client" />

/**
 * Пользовательские переменные окружения.
 *
 * vite/client описывает только встроенные (MODE, BASE_URL, DEV), а остальные
 * попадают в индексную сигнатуру `[key: string]: any`. Без этого описания
 * import.meta.env.VITE_API_BASE_URL был бы any, и опечатка в имени прошла бы
 * незамеченной.
 *
 * Держать в синхроне с .env.example.
 */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
