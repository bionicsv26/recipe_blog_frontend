<script
    setup
    lang="ts"
>
import {ref, onMounted, watch} from 'vue';
import {recipesApi} from '@/api/recipes.api';
import type {RecipeSummary} from '@/types/recipe';
import RecipeCard from './RecipeCard.vue';

const props = defineProps<{
  recipeId: string;
}>();

const similarRecipes = ref<RecipeSummary[]>([]);
const isLoading = ref(false);

async function loadSimilar() {
  if (!props.recipeId) return;
  isLoading.value = true;
  try {
    similarRecipes.value = await recipesApi.getSimilarRecipes(props.recipeId, 3);
  } catch (err) {
    console.error('Не удалось загрузить похожие рецепты', err);
    similarRecipes.value = [];
  } finally {
    isLoading.value = false;
  }
}

onMounted(loadSimilar);
watch(() => props.recipeId, loadSimilar);
</script>

<template>
  <section
      v-if="isLoading || similarRecipes.length > 0"
      class="flex flex-col gap-6"
  >
    <div class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Вам также может понравиться
        </h2>
        <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Похожие блюда из этой же категории
        </p>
      </div>
    </div>

    <!-- Скелетон загрузки -->
    <div
        v-if="isLoading"
        class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      <div
          v-for="i in 3"
          :key="i"
          class="h-72 rounded-2xl border border-slate-200 bg-white p-4 animate-pulse dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="aspect-[16/10] w-full rounded-xl bg-slate-200 dark:bg-slate-800"></div>
        <div class="mt-4 h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800"></div>
        <div class="mt-2 h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800"></div>
      </div>
    </div>

    <!-- Сетка похожих рецептов -->
    <div
        v-else
        class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      <RecipeCard
          v-for="item in similarRecipes"
          :key="item.id"
          :recipe="item"
      />
    </div>
  </section>
</template>