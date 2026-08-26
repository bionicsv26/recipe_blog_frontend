<script
    setup
    lang="ts"
>
import {onMounted, ref} from 'vue';
import {useRecipesStore} from '@/stores/recipes.store';
import RecipeSearchInput from '@/components/recipes/RecipeSearchInput.vue';
import RecipeFilters from '@/components/recipes/RecipeFilters.vue';
import RecipeGrid from '@/components/recipes/RecipeGrid.vue';

const store = useRecipesStore();

// Состояние открытия мобильной панели фильтров
const isMobileFiltersOpen = ref(false);

onMounted(async () => {
  await Promise.all([
    store.fetchCategoriesAndTags(),
    store.fetchRecipes(1),
  ]);
});

function handleSearch(query: string) {
  store.filters.search = query;
  store.fetchRecipes(1);
}

function handlePageChange(page: number) {
  store.setPage(page);
  // Плавный скролл наверх страницы при переключении
  window.scrollTo({top: 0, behavior: 'smooth'});
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 py-8 dark:bg-slate-950">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

      <!-- Заголовок страницы и статистика -->
      <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
            Каталог рецептов
          </h1>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Найдено рецептов:
            <span class="font-semibold text-slate-700 dark:text-slate-200">{{
                store.pagination.total
              }}</span>
          </p>
        </div>

        <!-- Кнопка мобильных фильтров -->
        <div class="flex items-center gap-2 lg:hidden">
          <button
              type="button"
              class="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              @click="isMobileFiltersOpen = !isMobileFiltersOpen"
          >
            <font-awesome-icon icon="sliders" />
            <span>Фильтры</span>
            <span
                v-if="store.hasActiveFilters"
                class="flex h-2 w-2 rounded-full bg-emerald-500"
            ></span>
          </button>
        </div>
      </div>

      <!-- Поисковая строка -->
      <div class="mb-8">
        <RecipeSearchInput
            v-model="store.filters.search"
            placeholder="Поиск по названию блюда или ингредиентам..."
            @search="handleSearch"
        />
      </div>

      <!-- Основная сетка: Боковая панель + Список рецептов -->
      <div class="grid grid-cols-1 gap-8 lg:grid-cols-4">

        <!-- Десктопный сайдбар с фильтрами -->
        <div class="hidden lg:block lg:col-span-1">
          <div class="sticky top-6">
            <RecipeFilters />
          </div>
        </div>

        <!-- Мобильная панель фильтров (аккордеон) -->
        <div
            v-if="isMobileFiltersOpen"
            class="block lg:hidden"
        >
          <RecipeFilters />
        </div>

        <!-- Контент: Сетка рецептов и пагинация -->
        <div class="lg:col-span-3 flex flex-col">

          <!-- Ошибка при загрузке -->
          <div
              v-if="store.error"
              class="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <div class="flex items-center gap-2">
              <font-awesome-icon icon="circle-exclamation" />
              <span>{{ store.error }}</span>
            </div>
          </div>

          <!-- Сетка карточек со скелетонами -->
          <RecipeGrid
              :recipes="store.recipes"
              :is-loading="store.isLoading"
              :has-active-filters="store.hasActiveFilters"
              @reset-filters="store.resetFilters"
          />

          <!-- Пагинация -->
          <div
              v-if="store.pagination.totalPages > 1"
              class="mt-10 flex items-center justify-between border-t border-slate-200 pt-6 dark:border-slate-800"
          >
            <button
                type="button"
                :disabled="!store.pagination.hasPrevPage || store.isLoading"
                class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                @click="handlePageChange(store.pagination.page - 1)"
            >
              <font-awesome-icon icon="arrow-left" />
              <span>Назад</span>
            </button>

            <div class="text-sm text-slate-600 dark:text-slate-400">
              Страница
              <span class="font-semibold text-slate-900 dark:text-slate-100">{{
                  store.pagination.page
                }}</span> из
              <span class="font-semibold text-slate-900 dark:text-slate-100">{{
                  store.pagination.totalPages
                }}</span>
            </div>

            <button
                type="button"
                :disabled="!store.pagination.hasNextPage || store.isLoading"
                class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                @click="handlePageChange(store.pagination.page + 1)"
            >
              <span>Вперед</span>
              <font-awesome-icon icon="arrow-right" />
            </button>
          </div>

        </div>
      </div>

    </div>
  </div>
</template>