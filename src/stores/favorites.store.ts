import {defineStore} from 'pinia';
import {ref, computed} from 'vue';
import {favoritesApi} from '@/api/favorites.api';
import {useAuthStore} from './auth.store';
import type {FavoriteItem} from '@/types/favorite';
import {getErrorMessage} from '@/api/error';

export const useFavoritesStore = defineStore('favorites', () => {
  const authStore = useAuthStore();

  const favorites = ref<FavoriteItem[]>([]);
  const favoriteRecipeIds = ref<Set<string>>(new Set());
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  const isFavorite = computed(() => (recipeId: string) => {
    return favoriteRecipeIds.value.has(recipeId);
  });

  async function fetchFavorites(page = 1) {
    if (!authStore.isAuthenticated) {
      favorites.value = [];
      favoriteRecipeIds.value.clear();
      return;
    }

    isLoading.value = true;
    error.value = null;

    try {
      const response = await favoritesApi.getFavorites(page);
      favorites.value = response.data;
      favoriteRecipeIds.value = new Set(response.data.map((item) => item.recipeId));
    } catch (err: unknown) {
      error.value = getErrorMessage(err, 'Ошибка загрузки избранного');
    } finally {
      isLoading.value = false;
    }
  }

  async function checkFavoriteStatus(recipeId: string): Promise<boolean> {
    if (!authStore.isAuthenticated) return false;

    try {
      const status = await favoritesApi.checkIsFavorite(recipeId);
      if (status) {
        favoriteRecipeIds.value.add(recipeId);
      } else {
        favoriteRecipeIds.value.delete(recipeId);
      }
      return status;
    } catch {
      return false;
    }
  }

  async function toggleFavorite(recipeId: string): Promise<boolean> {
    if (!authStore.isAuthenticated) {
      throw new Error('UNAUTHORIZED');
    }

    const currentlyFavorite = favoriteRecipeIds.value.has(recipeId);

    // Оптимистичное обновление UI
    if (currentlyFavorite) {
      favoriteRecipeIds.value.delete(recipeId);
      favorites.value = favorites.value.filter((item) => item.recipeId !== recipeId);
    } else {
      favoriteRecipeIds.value.add(recipeId);
    }

    try {
      if (currentlyFavorite) {
        await favoritesApi.removeFromFavorites(recipeId);
        return false;
      } else {
        await favoritesApi.addToFavorites(recipeId);
        return true;
      }
    } catch (err: unknown) {
      // Откат оптимистичного обновления в случае ошибки
      if (currentlyFavorite) {
        favoriteRecipeIds.value.add(recipeId);
      } else {
        favoriteRecipeIds.value.delete(recipeId);
      }
      error.value = getErrorMessage(err, 'Не удалось обновить закладки');
      throw err;
    }
  }

  return {
    favorites,
    favoriteRecipeIds,
    isLoading,
    error,
    isFavorite,
    fetchFavorites,
    checkFavoriteStatus,
    toggleFavorite,
  };
});
