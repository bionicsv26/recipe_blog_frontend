import type {Schema, RequestBody, ApiResponse} from './api';
// import type {components} from './api.generated';

// Рантайм-константа со всеми ролями (синхронизирована со схемой OpenAPI Role)
export const Role = {
  USER: 'USER',
  CHEF: 'CHEF',
  MODERATOR: 'MODERATOR',
  ADMIN: 'ADMIN',
} as const;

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

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  jti?: string;
  iat?: number;
  exp?: number;
}
