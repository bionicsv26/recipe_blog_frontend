import { z, type ZodError } from "zod";

export const RecipeDifficultyEnum = z.enum(["EASY", "MEDIUM", "HARD"], {
  message: "Выберите уровень сложности",
});

// Хелпер для необязательных строковых URL (пустая строка превращается в null)
const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val === "" ? null : val))
  .pipe(z.url("Некорректный URL изображения").nullable().optional());

export const ingredientSchema = z.object({
  name: z
    .string({ error: "Укажите название ингредиента" })
    .trim()
    .min(1, "Укажите название ингредиента")
    .max(100, "Название ингредиента слишком длинное"),
  amount: z.coerce
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Укажите количество"
          : "Количество должно быть числом",
    })
    .positive("Количество должно быть больше 0")
    .max(99999, "Слишком большое значение"),
  unit: z
    .string({ error: "Укажите единицу измерения" })
    .trim()
    .min(1, "Укажите единицу измерения")
    .max(20, "Единица измерения не должна превышать 20 символов"),
});

export const recipeStepSchema = z.object({
  stepNumber: z.coerce.number().int().positive(),
  description: z
    .string({ error: "Описание шага обязательно" })
    .trim()
    .min(5, "Описание шага должно содержать не менее 5 символов")
    .max(2000, "Описание шага не должно превышать 2000 символов"),
  imageUrl: optionalUrlSchema,
});

export const recipeFormSchema = z.object({
  title: z
    .string({ error: "Название рецепта обязательно" })
    .trim()
    .min(3, "Название рецепта должно быть не менее 3 символов")
    .max(150, "Название рецепта не должно превышать 150 символов"),

  description: z
    .string()
    .trim()
    .max(1000, "Краткое описание не должно превышать 1000 символов")
    .optional()
    .default(""),

  prepTime: z.coerce
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Укажите количество"
          : "Количество должно быть числом",
    })
    .int("Время подготовки должно быть целым числом")
    .nonnegative("Время не может быть отрицательным")
    .max(1440, "Время подготовки не может превышать 24 часа"),

  cookTime: z.coerce
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Укажите количество"
          : "Количество должно быть числом",
    })
    .int("Время приготовления должно быть целым числом")
    .positive("Время готовки должно быть больше 0 минут")
    .max(1440, "Время готовки не может превышать 24 часа"),

  servings: z.coerce
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Укажите количество"
          : "Количество должно быть числом",
    })
    .int("Количество порций должно быть целым числом")
    .min(1, "Минимум 1 порция")
    .max(100, "Максимум 100 порций"),

  difficulty: RecipeDifficultyEnum,

  coverImageUrl: optionalUrlSchema,

  categoryIds: z
    .array(z.uuid("Некорректный ID категории"))
    .min(1, "Выберите хотя бы одну категорию"),

  tags: z
    .array(
      z
        .string()
        .trim()
        .min(2, "Тег должен быть не короче 2 символов")
        .max(30, "Тег не должен превышать 30 символов"),
    )
    .max(10, "Можно указать не более 10 тегов")
    .default([]),

  ingredients: z
    .array(ingredientSchema)
    .min(1, "Добавьте хотя бы один ингредиент"),

  steps: z
    .array(recipeStepSchema)
    .min(1, "Добавьте хотя бы один шаг приготовления"),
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
    return { success: true, data: result.data };
  }

  const errors: Record<string, string> = {};
  for (const issue of (result.error as ZodError).issues) {
    const path = issue.path.join("."); // 'ingredients.0.name', 'steps.1.description'
    if (!errors[path]) {
      errors[path] = issue.message;
    }
  }

  return { success: false, errors };
}
