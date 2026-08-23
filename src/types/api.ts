import type {components, paths} from './api.generated';

// 1. Извлечение схем сущностей (DTO)
export type Schema<T extends keyof components['schemas']> = components['schemas'][T];

// 2. Извлечение тела запроса (JSON)
export type RequestBody<
  Path extends keyof paths,
  Method extends keyof paths[Path],
> = paths[Path][Method] extends {
    requestBody: { content: { 'application/json': infer B } }
  }
  ? B
  : paths[Path][Method] extends {
      requestBody?: { content: { 'application/json': infer B } }
    }
    ? B
    : never;

// 3. Извлечение успешного ответа (200 OK / 201 Created)
export type ApiResponse<
  Path extends keyof paths,
  Method extends keyof paths[Path] = 'get',
> = paths[Path][Method] extends {
    responses: { 200: { content: { 'application/json': infer R } } }
  }
  ? R
  : paths[Path][Method] extends {
      responses: { 201: { content: { 'application/json': infer R } } }
    }
    ? R
    : never;

// 4. Извлечение Query-параметров
export type QueryParams<
  Path extends keyof paths,
  Method extends keyof paths[Path] = 'get',
> = paths[Path][Method] extends { parameters: { query?: infer Q } } ? Q : never;