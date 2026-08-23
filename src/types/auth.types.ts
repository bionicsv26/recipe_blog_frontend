import type {Schema, RequestBody, ApiResponse} from './api';

// Рантайм-константа со всеми ролями
export const Role = {
  USER: 'USER',
  CHEF: 'CHEF',
  MODERATOR: 'MODERATOR',
  ADMIN: 'ADMIN',
} as const;

// TypeScript-тип для статической проверки ('USER' | 'CHEF' | 'MODERATOR' | 'ADMIN')
export type Role = (typeof Role)[keyof typeof Role];

export type UserProfile = Schema<'UserProfileDto'>;

// DTO запросов и ответов
export type LoginDto = RequestBody<'/auth/login', 'post'>;
export type RegisterDto = RequestBody<'/auth/register', 'post'>;
export type AuthResponse = ApiResponse<'/auth/login', 'post'>;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  iat?: number;
  exp?: number;
}