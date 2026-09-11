import {defineStore} from 'pinia';
import {ref, computed} from 'vue';
import {recipesApi} from '@/api/recipes.api';
import type {
  Category,
  PaginatedResponse,
  RecipeDifficulty,
  RecipeQueryParams,
  RecipeSummary,
  RecipeDetail,
  Tag,
} from '@/types/recipe';
import type {RecipeFormValues} from '@/schemas/recipe.schema';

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
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Фильтры
  const filters = ref<{
    search: string;
    categoryId: string;
    tags: string[];
    difficulty: RecipeDifficulty | '';
    maxTime: number | null;
    sortBy: 'createdAt' | 'viewsCount' | 'rating' | 'cookTime';
    sortOrder: 'asc' | 'desc';
  }>({
    search: '',
    categoryId: '',
    tags: [],
    difficulty: '',
    maxTime: null,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  // Вычисляемые свойства
  const hasActiveFilters = computed(() => {
    return (
      Boolean(filters.value.search) ||
      Boolean(filters.value.categoryId) ||
      filters.value.tags.length > 0 ||
      Boolean(filters.value.difficulty) ||
      filters.value.maxTime !== null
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
    if (filters.value.categoryId) params.categoryId = filters.value.categoryId;
    if (filters.value.tags.length) params.tags = filters.value.tags;
    if (filters.value.difficulty) params.difficulty = filters.value.difficulty;
    if (filters.value.maxTime) params.maxTime = filters.value.maxTime;

    return params;
  });

  // Действия: Каталог и списки
  async function fetchRecipes(page = 1) {
    isLoading.value = true;
    error.value = null;
    pagination.value.page = page;

    try {
      const response = await recipesApi.getRecipes(queryParams.value);

      recipes.value = response.items;
      pagination.value = response.meta;

    } catch (err: any) {
      error.value = err.response?.data?.message || 'Ошибка при загрузке списка рецептов';
      recipes.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchCategoriesAndTags() {
    isCategoriesLoading.value = true;
    try {
      const [cats, tgs] = await Promise.all([
        categories.value.length ? Promise.resolve(categories.value) : recipesApi.getCategories().catch(() => []),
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

  async function resetFilters() {
    filters.value = {
      search: '',
      categoryId: '',
      tags: [],
      difficulty: '',
      maxTime: null,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };
    await fetchRecipes(1);
  }

  async function fetchRecipeById(id: string) {
    isLoading.value = true;
    error.value = null;
    try {
      const recipe = await recipesApi.getRecipeById(id);
      currentRecipe.value = recipe;
      return recipe;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Ошибка при загрузке рецепта';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function createRecipe(payload: RecipeFormValues) {
    isSubmitting.value = true;
    error.value = null;
    try {
      const created = await recipesApi.createRecipe(payload);
      return created;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Не удалось создать рецепт';
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function updateRecipe(id: string, payload: RecipeFormValues) {
    isSubmitting.value = true;
    error.value = null;
    try {
      const updated = await recipesApi.updateRecipe(id, payload);
      if (currentRecipe.value?.id === id) {
        currentRecipe.value = updated;
      }
      return updated;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Не удалось обновить рецепт';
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
    fetchRecipeById,
    createRecipe,
    updateRecipe,
    clearCurrentRecipe,
    setPage,
    resetFilters,
  };
});