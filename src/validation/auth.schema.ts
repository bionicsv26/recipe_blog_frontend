import {z} from 'zod';

export const registerSchema = z
  .object({
    username: z
      .string()
      .min(1, 'Имя пользователя обязательно')
      .min(3, 'Имя пользователя должно содержать минимум 3 символа')
      .max(30, 'Имя пользователя не должно превышать 30 символов')
      .regex(/^[a-zA-Z0-9_]+$/, 'Разрешены только латинские буквы, цифры и знак _'),
    email: z
      .string()
      .min(1, 'Email обязателен')
      .email('Введите корректный email адрес'),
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

export type RegisterFormValues = z.infer<typeof registerSchema>;