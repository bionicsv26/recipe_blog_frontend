import {z} from 'zod';
import {RecipeDifficultyEnum} from './recipe.schema';

/**
 * Черновик читается из localStorage — источника, которому нельзя доверять,
 * и содержит частично введённую форму. Поэтому:
 *
 * - ограничений содержимого нет: title.min(3) из recipeFormSchema отбросил
 *   бы легитимный незавершённый черновик;
 * - .catch() на каждом поле спасает то, что читается, вместо отказа целиком:
 *   потеря одного повреждённого поля лучше потери всей набранной формы;
 * - массивы не бывают пустыми: форма всегда держит хотя бы одну строку.
 */
const draftIngredientSchema = z.object({
  name: z.string().catch(''),
  amount: z.number().catch(0),
  unit: z.string().catch('г'),
});

const draftStepSchema = z.object({
  stepNumber: z.number().int().catch(1),
  description: z.string().catch(''),
  imageUrl: z.string().nullable().optional().catch(null),
});

export const recipeDraftSchema = z.object({
  title: z.string().catch(''),
  description: z.string().catch(''),
  prepTime: z.number().catch(0),
  cookTime: z.number().catch(0),
  servings: z.number().catch(1),
  difficulty: RecipeDifficultyEnum.catch('MEDIUM'),
  coverImageUrl: z.string().nullable().optional().catch(null),
  categoryIds: z.array(z.string()).catch([]),
  tags: z.array(z.string()).catch([]),
  ingredients: z
    .array(draftIngredientSchema)
    .min(1)
    .catch([{name: '', amount: 0, unit: 'г'}]),
  steps: z
    .array(draftStepSchema)
    .min(1)
    .catch([{stepNumber: 1, description: '', imageUrl: null}]),
});

export const SavedDraftSchema = z.object({
  data: recipeDraftSchema,
  savedAt: z.iso.datetime(),
});

export type SavedDraft = z.infer<typeof SavedDraftSchema>;
