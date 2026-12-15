import type { RequestBody } from "@/types/api";
import type { RecipeFormValues } from "@/schemas/recipe.schema";

export type CreateRecipePayload = RequestBody<"/recipes", "post">;
export type UpdateRecipePayload = RequestBody<"/recipes/{id}", "patch">;

/**
 * Форма → контракт API.
 *
 * Форма живёт в своих терминах (description шага, порядок по позиции),
 * контракт — в терминах БД (instruction, явный order). Преобразование
 * в одном месте, чтобы редактор и превью не расходились.
 */
export function toRecipePayload(
  form: RecipeFormValues,
  isPublished?: boolean,
): CreateRecipePayload {
  return {
    title: form.title,
    description: form.description,
    coverImageUrl: form.coverImageUrl ?? null,
    prepTime: form.prepTime,
    cookTime: form.cookTime,
    servings: form.servings,
    difficulty: form.difficulty,
    categoryIds: form.categoryIds,
    tags: form.tags,
    ingredients: form.ingredients.map((ing, idx) => ({
      name: ing.name,
      amount: ing.amount,
      unit: ing.unit,
      order: idx + 1,
    })),
    steps: form.steps.map((step, idx) => ({
      stepNumber: step.stepNumber || idx + 1,
      instruction: step.description,
      imageUrl: step.imageUrl ?? null,
    })),
    isPublished: isPublished ?? false,
  };
}
