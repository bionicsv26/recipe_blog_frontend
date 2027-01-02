import {z} from 'zod';

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(1, 'Имя пользователя обязательно')
    .min(3, 'Имя пользователя должно содержать минимум 3 символа')
    .max(30, 'Имя пользователя не должно превышать 30 символов')
    .regex(
      /^[a-zA-Zа-яА-ЯёЁ0-9_-]+$/,
      'Разрешены буквы (латиница и кириллица), цифры, дефис и знак _',
    ),
  firstName: z.string().max(50, 'Имя не должно превышать 50 символов').optional(),
  lastName: z.string().max(50, 'Фамилия не должна превышать 50 символов').optional(),
  bio: z.string().max(300, 'Биография не должна превышать 300 символов').optional(),
  avatarUrl: z.url('Некорректный URL аватара').nullable().optional(),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;
