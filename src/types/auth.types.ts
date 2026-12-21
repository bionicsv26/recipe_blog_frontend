import type {Schema, RequestBody, ApiResponse} from './api';

// Рантайм-константа ролей: из типов значения не получить, а CASL они нужны.
// satisfies ловит опечатку и роль, исчезнувшую из контракта. Полноту не
// проверяет: новую роль в спеке придётся добавить здесь вручную.
export const Role = {
  USER: 'USER',
  CHEF: 'CHEF',
  MODERATOR: 'MODERATOR',
  ADMIN: 'ADMIN',
} as const satisfies Record<string, UserProfile['role']>;

// TypeScript-тип для статической проверки ('USER' | 'CHEF' | 'MODERATOR' | 'ADMIN')
export type Role = (typeof Role)[keyof typeof Role];

// Тип профиля пользователя из OpenAPI схемы ответа
export type UserProfile = Schema<'UserProfileResponseDto'>;
export type UserProfileDetails = Schema<'UserProfileDetailsDto'>;
export type CaslRule = Schema<'CaslRuleDto'>;

// DTO запросов и ответов
export type LoginDto = RequestBody<'/auth/login', 'post'>;
export type RegisterDto = RequestBody<'/auth/register', 'post'>;
export type ForgotPasswordDto = RequestBody<'/auth/forgot-password', 'post'>;
export type ResetPasswordDto = RequestBody<'/auth/reset-password', 'post'>;
export type AuthResponse = ApiResponse<'/auth/login', 'post'>;

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  jti?: string;
  iat?: number;
  exp?: number;
}
