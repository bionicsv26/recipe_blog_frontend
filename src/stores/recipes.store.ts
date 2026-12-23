import {defineStore} from 'pinia';
import {ref, computed} from 'vue';
import {recipesApi} from '@/api/recipes.api';
import {toRecipePayload} from '@/api/recipe.mapper';
import type {
  Category,
  PaginatedResponse,
  RecipeQueryParams,
  RecipeSummary,
  RecipeDetail,
  Tag,
} from '@/types/recipe';
import type {RecipeFormValues} from '@/schemas/recipe.schema';
import {DEFAULT_FILTERS, type CatalogFilters} from '@/utils/catalog-query';
import {reportError, runAction} from '@/api/error-reporting';

export const useRecipesStore = defineStore('recipes', () => {
  // Состояние данных каталога
  const recipes = ref<RecipeSummary[]>([]);
  const currentRecipe = ref<RecipeDetail | null>(null);
  const categories = ref<Category[]>([]);
  const tags = ref<Tag[]>([]);

  // Состояния загрузки и ошибок
  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const isCategoriesLoading = ref(false);
  const error = ref<string | null>(null);

  // Пагинация
  const pagination = ref<PaginatedResponse<RecipeSummary>['meta']>({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });

  // Фильтры
  const filters = ref<CatalogFilters>({...DEFAULT_FILTERS, tagSlugs: []});

  // Вычисляемые свойства
  const hasActiveFilters = computed(() => {
    return (
      Boolean(filters.value.search) ||
      Boolean(filters.value.categorySlug) ||
      filters.value.tagSlugs.length > 0 ||
      Boolean(filters.value.difficulty) ||
      filters.value.maxTime !== null ||
      Boolean(filters.value.authorId)
    );
  });

  const queryParams = computed<RecipeQueryParams>(() => {
    const params: RecipeQueryParams = {
      page: pagination.value.page,
      limit: pagination.value.limit,
      sortBy: filters.value.sortBy,
      sortOrder: filters.value.sortOrder,
    };

    if (filters.value.search.trim()) params.search = filters.value.search.trim();
    if (filters.value.categorySlug) params.categorySlug = filters.value.categorySlug;
    if (filters.value.tagSlugs.length) params.tagSlugs = [...filters.value.tagSlugs];
    if (filters.value.difficulty) params.difficulty = filters.value.difficulty;
    if (filters.value.maxTime !== null) params.maxTime = filters.value.maxTime;
    if (filters.value.authorId) params.authorId = filters.value.authorId;

    return params;
  });

  // Действия: Каталог и списки
  async function fetchRecipes(page = 1) {
    error.value = null;
    pagination.value.page = page;

    const res = await runAction(() => recipesApi.getRecipes(queryParams.value), {
      fallback: 'Ошибка при загрузке списка рецептов',
      channel: 'inline',
      loading: isLoading,
    });

    if (!res.ok) {
      error.value = res.message;
      recipes.value = [];
      return;
    }

    recipes.value = res.data.items;
    pagination.value = res.data.meta;
  }

  async function fetchCategoriesAndTags() {
    isCategoriesLoading.value = true;
    try {
      const [cats, tgs] = await Promise.all([
        categories.value.length
          ? Promise.resolve(categories.value)
          : recipesApi.getCategories().catch(() => []),
        tags.value.length ? Promise.resolve(tags.value) : recipesApi.getTags().catch(() => []),
      ]);
      categories.value = cats;
      tags.value = tgs;
    } finally {
      isCategoriesLoading.value = false;
    }
  }

  async function setPage(page: number) {
    if (page >= 1 && page <= pagination.value.totalPages) {
      await fetchRecipes(page);
    }
  }

  async function fetchRecipeBySlug(slug: string) {
    isLoading.value = true;
    error.value = null;
    try {
      const recipe = await recipesApi.getRecipeBySlug(slug);
      currentRecipe.value = recipe;
      return recipe;
    } catch (err: unknown) {
      error.value = reportError(err, {
        fallback: 'Ошибка при загрузке рецепта',
        channel: 'inline',
      });
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function createRecipe(payload: RecipeFormValues) {
    isSubmitting.value = true;
    error.value = null;
    try {
      return await recipesApi.createRecipe(toRecipePayload(payload));
    } catch (err: unknown) {
      error.value = reportError(err, {
        fallback: 'Не удалось создать рецепт',
        channel: 'inline',
      });
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function updateRecipe(id: string, payload: RecipeFormValues) {
    isSubmitting.value = true;
    error.value = null;
    try {
      const updated = await recipesApi.updateRecipe(id, toRecipePayload(payload));
      if (currentRecipe.value?.id === id) {
        currentRecipe.value = updated;
      }
      return updated;
    } catch (err: unknown) {
      error.value = reportError(err, {
        fallback: 'Не удалось обновить рецепт',
        channel: 'inline',
      });
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  function clearCurrentRecipe() {
    currentRecipe.value = null;
  }

  return {
    // State
    recipes,
    currentRecipe,
    categories,
    tags,
    isLoading,
    isSubmitting,
    isCategoriesLoading,
    error,
    pagination,
    filters,
    // Getters
    hasActiveFilters,
    queryParams,
    // Actions
    fetchRecipes,
    fetchCategoriesAndTags,
    fetchRecipeBySlug,
    createRecipe,
    updateRecipe,
    clearCurrentRecipe,
    setPage,
  };
});
