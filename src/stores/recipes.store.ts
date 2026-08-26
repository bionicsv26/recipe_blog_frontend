import {defineStore} from 'pinia';
import {ref, computed} from 'vue';
import {recipesApi} from '@/api/recipes.api';
import type {
  Category,
  PaginatedResponse,
  RecipeDifficulty,
  RecipeQueryParams,
  RecipeSummary,
  Tag,
} from '@/types/recipe';

export const useRecipesStore = defineStore('recipes', () => {
  // Состояние данных
  const recipes = ref<RecipeSummary[]>([]);
  const categories = ref<Category[]>([]);
  const tags = ref<Tag[]>([]);

  // Состояния загрузки и ошибок
  const isLoading = ref(false);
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

  // Действия (Actions)
  async function fetchRecipes(page = 1) {
    isLoading.value = true;
    error.value = null;
    pagination.value.page = page;

    try {
      const response = await recipesApi.getRecipes(queryParams.value);
      recipes.value = response.data;
      pagination.value = response.meta;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Ошибка при загрузке списка рецептов';
      recipes.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchCategoriesAndTags() {
    if (categories.value.length && tags.value.length) return;

    isCategoriesLoading.value = true;
    try {
      const [cats, tgs] = await Promise.all([
        recipesApi.getCategories().catch(() => []),
        recipesApi.getTags().catch(() => []),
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

  return {
    // State
    recipes,
    categories,
    tags,
    isLoading,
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
    setPage,
    resetFilters,
  };
});