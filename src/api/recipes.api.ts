import apiClient from './client';
import type {
  Category,
  PaginatedResponse,
  RecipeDetail,
  RecipeQueryParams,
  RecipeSummary,
  Tag,
} from '@/types/recipe';

export const recipesApi = {
  /**
   * Получение списка рецептов с пагинацией и фильтрами
   */
  async getRecipes(params: RecipeQueryParams = {}): Promise<PaginatedResponse<RecipeSummary>> {
    const response = await apiClient.get<PaginatedResponse<RecipeSummary>>('/recipes', {
      params,
    });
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
    const response = await apiClient.get<Category[]>('/categories');
    return response.data;
  },

  /**
   * Получение списка популярных или всех тегов
   */
  async getTags(): Promise<Tag[]> {
    const response = await apiClient.get<Tag[]>('/tags');
    return response.data;
  },

  /**
   * Получение похожих рецептов по ID текущего рецепта
   */
  async getSimilarRecipes(recipeId: string, limit = 3): Promise<RecipeSummary[]> {
    const response = await apiClient.get<RecipeSummary[]>(`/recipes/${recipeId}/similar`, {
      params: {limit},
    });
    return response.data;
  },

  /**
   * Удалить рецепт по ID
   */
  async deleteRecipe(id: string): Promise<void> {
    await apiClient.delete(`/recipes/${id}`);
  },
};