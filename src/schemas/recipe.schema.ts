import {z, type ZodError} from 'zod';

export const RecipeDifficultyEnum = z.enum(['EASY', 'MEDIUM', 'HARD'], {
  errorMap: () => ({message: 'Выберите уровень сложности'}),
});

export const ingredientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Укажите название ингредиента')
    .max(100, 'Название ингредиента слишком длинное'),
  amount: z
    .number({
      required_error: 'Укажите количество',
      invalid_type_error: 'Количество должно быть числом',
    })
    .positive('Количество должно быть больше 0')
    .max(99999, 'Слишком большое значение'),
  unit: z
    .string()
    .trim()
    .min(1, 'Укажите единицу измерения')
    .max(20, 'Единица измерения не должна превышать 20 символов'),
});

export const recipeStepSchema = z.object({
  stepNumber: z.number().int().positive(),
  description: z
    .string()
    .trim()
    .min(5, 'Описание шага должно содержать не менее 5 символов')
    .max(2000, 'Описание шага не должно превышать 2000 символов'),
  imageUrl: z
    .url('Некорректный URL изображения')
    .optional()
    .nullable()
    .or(z.literal('')),
});

export const recipeFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Название рецепта должно быть не менее 3 символов')
    .max(150, 'Название рецепта не должно превышать 150 символов'),

  description: z
    .string()
    .trim()
    .max(1000, 'Краткое описание не должно превышать 1000 символов')
    .optional()
    .or(z.literal('')),

  prepTime: z
    .number({
      required_error: 'Укажите время подготовки',
      invalid_type_error: 'Время должно быть числом',
    })
    .int('Время подготовки должно быть целым числом')
    .nonnegative('Время не может быть отрицательным')
    .max(1440, 'Время подготовки не может превышать 24 часа'),

  cookTime: z
    .number({
      required_error: 'Укажите время приготовления',
      invalid_type_error: 'Время должно быть числом',
    })
    .int('Время приготовления должно быть целым числом')
    .positive('Время готовки должно быть больше 0 минут')
    .max(1440, 'Время готовки не может превышать 24 часа'),

  servings: z
    .number({
      required_error: 'Укажите количество порций',
      invalid_type_error: 'Количество порций должно быть числом',
    })
    .int('Количество порций должно быть целым числом')
    .min(1, 'Минимум 1 порция')
    .max(100, 'Максимум 100 порций'),

  difficulty: RecipeDifficultyEnum,

  coverImageUrl: z
    .url('Некорректный URL обложки')
    .optional()
    .nullable()
    .or(z.literal('')),

  categoryIds: z
    .array(z.uuid('Некорректный ID категории'))
    .min(1, 'Выберите хотя бы одну категорию'),

  tags: z
    .array(
      z
        .string()
        .trim()
        .min(2, 'Тег должен быть не короче 2 символов')
        .max(30, 'Тег не должен превышать 30 символов'),
    )
    .max(10, 'Можно указать не более 10 тегов')
    .default([]),

  ingredients: z
    .array(ingredientSchema)
    .min(1, 'Добавьте хотя бы один ингредиент'),

  steps: z
    .array(recipeStepSchema)
    .min(1, 'Добавьте хотя бы один шаг приготовления'),
});

// Вывод типов из Zod-схемы
export type RecipeFormValues = z.infer<typeof recipeFormSchema>;
export type IngredientFormValue = z.infer<typeof ingredientSchema>;
export type RecipeStepFormValue = z.infer<typeof recipeStepSchema>;

export function validateRecipeForm(data: unknown): {
  success: boolean;
  data?: RecipeFormValues;
  errors?: Record<string, string>;
} {
  const result = recipeFormSchema.safeParse(data);

  if (result.success) {
    return {success: true, data: result.data};
  }

  const errors: Record<string, string> = {};
  for (const issue of (result.error as ZodError).issues) {
    const path = issue.path.join('.'); // Преобразует путь вида ['ingredients', 0, 'name'] в строку 'ingredients.0.name'
    if (!errors[path]) {
      errors[path] = issue.message;
    }
  }

  return {success: false, errors};
}