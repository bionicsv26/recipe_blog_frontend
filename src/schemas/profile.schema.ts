import {z} from 'zod';
import {usernameSchema} from '@/schemas/common.schema';

export const updateProfileSchema = z.object({
  username: usernameSchema,
  firstName: z.string().max(50, 'Имя не должно превышать 50 символов').optional(),
  lastName: z.string().max(50, 'Фамилия не должна превышать 50 символов').optional(),
  bio: z.string().max(300, 'Биография не должна превышать 300 символов').optional(),
  avatarUrl: z.url('Некорректный URL аватара').nullable().optional(),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;
