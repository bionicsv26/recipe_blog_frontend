import apiClient from "./client";
import type {
  Category,
  PaginatedResponse,
  RecipeDetail,
  RecipeQueryParams,
  RecipeSummary,
  Tag,
  MyRecipe,
} from "@/types/recipe";
import type { CreateRecipePayload, UpdateRecipePayload } from "./recipe.mapper";

export const recipesApi = {
  /**
   * Создание рецепта. Ответ — полная деталь (сервис включает связи).
   */
  async createRecipe(payload: CreateRecipePayload): Promise<RecipeDetail> {
    const response = await apiClient.post<RecipeDetail>("/recipes", payload);
    return response.data;
  },

  /**
   * Частичное обновление рецепта.
   */
  async updateRecipe(
    id: string,
    payload: UpdateRecipePayload,
  ): Promise<RecipeDetail> {
    const response = await apiClient.patch<RecipeDetail>(
      `/recipes/${id}`,
      payload,
    );
    return response.data;
  },

  /**
   * Свои рецепты, включая черновики. Плоский массив, без пагинации.
   */
  async getMyRecipes(): Promise<MyRecipe[]> {
    const response = await apiClient.get<MyRecipe[]>("/recipes/my");
    return response.data;
  },

  /**
   * Получение списка рецептов с пагинацией и фильтрами
   */
  async getRecipes(
    params: RecipeQueryParams = {},
  ): Promise<PaginatedResponse<RecipeSummary>> {
    const response = await apiClient.get<PaginatedResponse<RecipeSummary>>(
      "/recipes",
      {
        params,
      },
    );
    return response.data;
  },

  /**
   * Получение полной информации о рецепте по slug или id
   */
  async getRecipeBySlug(slug: string): Promise<RecipeDetail> {
    const response = await apiClient.get<RecipeDetail>(`/recipes/${slug}`);
    return response.data;
  },

  /**
   * Получение списка всех доступных категорий
   */
  async getCategories(): Promise<Category[]> {
    const response = await apiClient.get<Category[]>("/categories");
    return response.data;
  },

  /**
   * Получение списка популярных или всех тегов
   */
  async getTags(): Promise<Tag[]> {
    const response = await apiClient.get<Tag[]>("/tags");
    return response.data;
  },

  /**
   * Получение похожих рецептов по ID текущего рецепта
   */
  async getSimilarRecipes(
    recipeId: string,
    limit = 3,
  ): Promise<RecipeSummary[]> {
    const response = await apiClient.get<RecipeSummary[]>(
      `/recipes/${recipeId}/similar`,
      {
        params: { limit },
      },
    );
    return response.data;
  },

  /**
   * Удалить рецепт по ID
   */
  async deleteRecipe(id: string): Promise<void> {
    await apiClient.delete(`/recipes/${id}`);
  },
};
