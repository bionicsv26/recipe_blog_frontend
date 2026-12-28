import {defineStore} from 'pinia';
import {ref} from 'vue';
import {favoritesApi} from '@/api/favorites.api';
import {useAuthStore} from './auth.store';
import type {FavoriteRecipe, FavoritesMeta} from '@/types/favorite';
import {runAction} from '@/api/error-reporting';

export const useFavoritesStore = defineStore('favorites', () => {
  const authStore = useAuthStore();

  const favorites = ref<FavoriteRecipe[]>([]);
  const favoriteRecipeIds = ref<Set<string>>(new Set());
  const pendingIds = ref<Set<string>>(new Set());
  const meta = ref<FavoritesMeta | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  function isFavorite(recipeId: string): boolean {
    return favoriteRecipeIds.value.has(recipeId);
  }

  function isPending(recipeId: string): boolean {
    return pendingIds.value.has(recipeId);
  }

  async function fetchFavorites(page = 1) {
    if (!authStore.isAuthenticated) {
      favorites.value = [];
      favoriteRecipeIds.value.clear();
      meta.value = null;
      return;
    }

    error.value = null;

    const res = await runAction(() => favoritesApi.getFavorites(page), {
      fallback: 'Ошибка загрузки избранного',
      channel: 'inline',
      loading: isLoading,
    });

    if (!res.ok) {
      error.value = res.message;
      return;
    }

    const {items, meta: responseMeta} = res.data;
    favorites.value = items;
    meta.value = responseMeta;

    // Список — одна страница, флаги накапливаются: перезапись Set теряла
    // закладки со второй и последующих страниц.
    for (const item of items) {
      favoriteRecipeIds.value.add(item.id);
    }
  }

  async function checkFavoriteStatus(recipeId: string): Promise<boolean> {
    if (!authStore.isAuthenticated) return false;
    if (pendingIds.value.has(recipeId)) return isFavorite(recipeId);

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

    if (pendingIds.value.has(recipeId)) {
      return isFavorite(recipeId);
    }

    pendingIds.value.add(recipeId);

    const currentlyFavorite = favoriteRecipeIds.value.has(recipeId);
    const previousFavorites = favorites.value;

    if (currentlyFavorite) {
      favoriteRecipeIds.value.delete(recipeId);
      favorites.value = favorites.value.filter((item) => item.id !== recipeId);
    } else {
      favoriteRecipeIds.value.add(recipeId);
    }

    try {
      if (currentlyFavorite) {
        await favoritesApi.removeFromFavorites(recipeId);
        return false;
      }
      await favoritesApi.addToFavorites(recipeId);
      return true;
    } catch (err: unknown) {
      if (currentlyFavorite) {
        favoriteRecipeIds.value.add(recipeId);
        favorites.value = previousFavorites;
      } else {
        favoriteRecipeIds.value.delete(recipeId);
      }
      throw err;
    } finally {
      pendingIds.value.delete(recipeId);
    }
  }

  return {
    favorites,
    favoriteRecipeIds,
    meta,
    isLoading,
    error,
    isFavorite,
    isPending,
    fetchFavorites,
    checkFavoriteStatus,
    toggleFavorite,
  };
});
