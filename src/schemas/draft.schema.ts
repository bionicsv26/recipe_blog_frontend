import {z} from 'zod';

/**
 * Мягкая схема: мы читаем черновик из localStorage — источника, которому
 * нельзя доверять. Строгая RecipeFormSchema (title.min(3) и т.п.) здесь
 * отбросила бы частично введённую форму, а пользователь ожидает, что его
 * незавершённая работа сохранится.
 *
 * Конверт {data, savedAt} проверяем структурно: если он повреждён — значит
 * черновик нечитаем, и hasDraft = false. Сами поля внутри data валидируем
 * только при восстановлении в форму.
 */
export const DraftEnvelopeSchema = z.object({
  data: z.unknown(),
  savedAt: z.iso.datetime(),
});

export type DraftEnvelope = z.infer<typeof DraftEnvelopeSchema>;
