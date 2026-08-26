import apiClient from './client';
import type {FavoritesResponse} from '@/types/favorite';

export const favoritesApi = {
  /**
   * Получить список избранных рецептов текущего пользователя
   */
  async getFavorites(page = 1, limit = 12): Promise<FavoritesResponse> {
    const response = await apiClient.get<FavoritesResponse>('/favorites', {
      params: {page, limit},
    });
    return response.data;
  },

  /**
   * Проверить, находится ли рецепт в избранном
   */
  async checkIsFavorite(recipeId: string): Promise<boolean> {
    const response = await apiClient.get<{ isFavorite: boolean }>(
      `/favorites/check/${recipeId}`,
    );
    return response.data.isFavorite;
  },

  /**
   * Добавить рецепт в избранное
   */
  async addToFavorites(recipeId: string): Promise<void> {
    await apiClient.post(`/favorites/${recipeId}`);
  },

  /**
   * Удалить рецепт из избранного
   */
  async removeFromFavorites(recipeId: string): Promise<void> {
    await apiClient.delete(`/favorites/${recipeId}`);
  },
};