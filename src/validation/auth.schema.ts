import {z} from 'zod';

// Схема и тип формы входа
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email обязателен')
    .pipe(z.email('Введите корректный email адрес')),
  password: z
    .string()
    .min(1, 'Пароль обязателен')
    .min(8, 'Пароль должен содержать минимум 8 символов'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

// Схема и тип формы регистрации
export const registerSchema = z
  .object({
    username: z
      .string()
      .min(1, 'Имя пользователя обязательно')
      .min(3, 'Имя пользователя должно содержать минимум 3 символа')
      .max(30, 'Имя пользователя не должно превышать 30 символов')
      .regex(/^[a-zA-Zа-яА-ЯёЁ0-9_-]+$/, 'Разрешены буквы (латиница и кириллица), цифры, дефис и знак _'),
    email: z
      .string()
      .min(1, 'Email обязателен')
      .pipe(z.email('Введите корректный email адрес')),
    password: z
      .string()
      .min(1, 'Пароль обязателен')
      .min(8, 'Пароль должен быть не менее 8 символов')
      .regex(/[A-ZА-ЯЁ]/, 'Пароль должен содержать хотя бы одну заглавную букву')
      .regex(/[0-9]/, 'Пароль должен содержать хотя бы одну цифру'),
    confirmPassword: z.string().min(1, 'Подтвердите пароль'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .min(1, 'Email обязателен')
    .pipe(z.email('Введите корректный email адрес')),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, 'Пароль обязателен')
      .min(8, 'Пароль должен быть не менее 8 символов')
      .regex(/[A-Z]/, 'Пароль должен содержать хотя бы одну заглавную букву')
      .regex(/[0-9]/, 'Пароль должен содержать хотя бы одну цифру'),
    confirmPassword: z.string().min(1, 'Подтвердите пароль'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Введите текущий пароль'),
    newPassword: z
      .string()
      .min(1, 'Введите новый пароль')
      .min(8, 'Новый пароль должен содержать не менее 8 символов')
      .regex(/[A-ZА-ЯЁ]/, 'Новый пароль должен содержать хотя бы одну заглавную букву')
      .regex(/[0-9]/, 'Новый пароль должен содержать хотя бы одну цифру'),
    confirmPassword: z.string().min(1, 'Подтвердите новый пароль'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Новый пароль и подтверждение не совпадают',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'Новый пароль должен отличаться от текущего',
    path: ['newPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;