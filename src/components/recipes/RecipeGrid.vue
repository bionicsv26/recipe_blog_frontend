<script setup lang="ts">
import {computed} from 'vue';
import type {RecipeSummary} from '@/types/recipe';
import RecipeCard from './RecipeCard.vue';

interface Props {
  recipes: RecipeSummary[];
  isLoading?: boolean;
  skeletonCount?: number;
  hasActiveFilters?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isLoading: false,
  skeletonCount: 6,
  hasActiveFilters: false,
});

const emit = defineEmits<{
  (e: 'reset-filters'): void;
}>();

/**
 * Состояния сетки различаются визуально, но для скринридера раньше были
 * одинаковыми: скелетоны — пустые div, пустой список — просто текст.
 * Live-регион проговаривает переход загрузка → результат.
 */
const statusMessage = computed(() => {
  if (props.isLoading) return 'Загружаем рецепты';
  if (props.recipes.length === 0) {
    return props.hasActiveFilters
      ? 'По выбранным фильтрам ничего не найдено'
      : 'В каталоге пока нет рецептов';
  }
  return `Найдено рецептов: ${props.recipes.length}`;
});
</script>

<template>
  <div class="w-full" :aria-busy="isLoading">
    <p class="sr-only" role="status" aria-live="polite">{{ statusMessage }}</p>

    <!-- 1. Состояние загрузки: скелетоны скрыты от скринридера -->
    <div
      v-if="isLoading"
      aria-hidden="true"
      class="grid grid-cols-1 gap-6 motion-reduce:animate-none sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      <div
        v-for="index in skeletonCount"
        :key="`skeleton-${index}`"
        class="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-sm motion-reduce:animate-none dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="aspect-[16/10] w-full bg-slate-200 dark:bg-slate-800" />

        <div class="flex flex-1 flex-col p-4 sm:p-5">
          <div class="mb-3 flex min-h-[1.5rem] items-center justify-between">
            <div class="h-5 w-16 rounded-md bg-slate-200 dark:bg-slate-800" />
            <div class="h-4 w-14 rounded bg-slate-200 dark:bg-slate-800" />
          </div>

          <div
            class="mb-2 flex min-h-[2.75em] flex-col justify-center gap-2 text-base leading-snug"
          >
            <div class="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
            <div class="h-4 w-3/5 rounded bg-slate-200 dark:bg-slate-800" />
          </div>

          <div
            class="mb-4 flex min-h-[3.25em] flex-col justify-center gap-2 text-sm leading-relaxed"
          >
            <div class="h-3.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div class="h-3.5 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
          </div>

          <div
            class="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800"
          >
            <div class="flex items-center gap-2">
              <div class="h-6 w-6 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div class="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div class="h-3 w-8 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    </div>

    <!-- 2. Сетка с рецептами -->
    <ul
      v-else-if="recipes.length > 0"
      role="list"
      class="grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      <li v-for="recipe in recipes" :key="recipe.id" class="flex h-full">
        <RecipeCard :recipe="recipe" class="w-full" />
      </li>
    </ul>

    <!-- 3. Пустой список -->
    <div
      v-else
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-16 text-center dark:border-slate-800 dark:bg-slate-900/40"
    >
      <div
        class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
      >
        <font-awesome-icon icon="magnifying-glass" class="text-2xl" aria-hidden="true" />
      </div>

      <h2 class="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
        Рецепты не найдены
      </h2>

      <p class="max-w-md text-sm text-slate-500 dark:text-slate-400">
        {{
          hasActiveFilters
            ? 'По выбранным фильтрам или поисковому запросу ничего не нашлось. Попробуйте изменить параметры поиска.'
            : 'В каталоге пока нет ни одного опубликованного рецепта.'
        }}
      </p>

      <div v-if="hasActiveFilters" class="mt-6">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 motion-reduce:transition-none dark:focus-visible:ring-offset-slate-900"
          @click="emit('reset-filters')"
        >
          <font-awesome-icon icon="rotate-left" aria-hidden="true" />
          <span>Сбросить все фильтры</span>
        </button>
      </div>
    </div>
  </div>
</template>
