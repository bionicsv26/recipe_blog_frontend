<script setup lang="ts">
import {ref, onMounted, watch} from 'vue';
import {recipesApi} from '@/api/recipes.api';
import {runAction} from '@/api/error-reporting';
import type {RecipeSummary} from '@/types/recipe';
import RecipeCard from './RecipeCard.vue';
import LoadError from '@/components/common/LoadError.vue';

const props = defineProps<{
  recipeId: string;
}>();

const similarRecipes = ref<RecipeSummary[]>([]);
const isLoading = ref(false);
const loadError = ref<string | null>(null);

let currentRequestId = 0;

async function loadSimilar() {
  if (!props.recipeId) return;

  const requestId = ++currentRequestId;
  loadError.value = null;
  isLoading.value = true;

  const res = await runAction(() => recipesApi.getSimilarRecipes(props.recipeId, 3), {
    fallback: 'Не удалось загрузить похожие рецепты',
    channel: 'inline',
  });

  // Ответ устаревшего запроса не должен перетирать актуальный список.
  if (requestId !== currentRequestId) return;
  isLoading.value = false;

  if (!res.ok) {
    loadError.value = res.message;
    similarRecipes.value = [];
    return;
  }

  similarRecipes.value = res.data;
}

onMounted(loadSimilar);
watch(() => props.recipeId, loadSimilar);
</script>

<template>
  <section v-if="isLoading || loadError || similarRecipes.length > 0" class="flex flex-col gap-6">
    <div
      class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800"
    >
      <h2 class="flex items-center gap-2.5 text-xl font-bold text-slate-900 dark:text-slate-100">
        <span
          class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            class="h-4 w-4"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z"
            />
          </svg>
        </span>
        Похожие рецепты
      </h2>

      <span
        v-if="!isLoading && !loadError && similarRecipes.length > 0"
        class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      >
        {{ similarRecipes.length }}
      </span>
    </div>

    <LoadError v-if="loadError" :message="loadError" @retry="loadSimilar" />

    <div v-else-if="isLoading" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="index in 3"
        :key="`similar-skeleton-${index}`"
        class="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="aspect-[16/10] w-full bg-slate-200 dark:bg-slate-800" />
        <div class="flex flex-1 flex-col p-4 sm:p-5">
          <div class="mb-3 flex items-center justify-between">
            <div class="h-5 w-16 rounded-md bg-slate-200 dark:bg-slate-800" />
            <div class="h-4 w-14 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div class="mb-2 h-5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
          <div class="mb-4 h-3.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
          <div
            class="mt-auto flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
          >
            <div class="h-6 w-6 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div class="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    </div>

    <div v-else class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <RecipeCard v-for="recipe in similarRecipes" :key="recipe.id" :recipe="recipe" />
    </div>
  </section>
</template>
