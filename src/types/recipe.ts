import type { Schema, QueryParams } from "./api";

/** Форма списка каталога: { items, meta } */
type RecipeList = Schema<"RecipeListResponseDto">;

export type PaginationMeta = RecipeList["meta"];

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export type RecipeSummary = RecipeList["items"][number];
export type RecipeDetail = Schema<"RecipeDetailResponseDto">;
export type MyRecipe = Schema<"MyRecipeResponseDto">;
export type SimilarRecipe = Schema<"SimilarRecipeResponseDto">;

export type RecipeDifficulty = RecipeSummary["difficulty"];
export type AuthorProfile = RecipeSummary["author"];

export type Ingredient = RecipeDetail["ingredients"][number];
export type RecipeStep = RecipeDetail["steps"][number];
export type RecipeImage = RecipeDetail["images"][number];

/** Ссылка внутри рецепта: recipe.categories[].category */
export type CategoryRef = RecipeSummary["categories"][number]["category"];
export type TagRef = RecipeSummary["tags"][number]["tag"];

/** Ответы справочников — с _count.recipes */
export type Category = Schema<"CategoryWithCountResponseDto">;
export type Tag = Schema<"TagWithCountResponseDto">;

/** Query-контракт каталога: categorySlug, tagSlug, authorId, ingredient, popular */
export type RecipeQueryParams = QueryParams<"/recipes", "get">;
