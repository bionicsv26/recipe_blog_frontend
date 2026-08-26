<script
    setup
    lang="ts"
>
import {ref, onMounted, watch} from 'vue';
import {useRoute, useRouter, RouterLink} from 'vue-router';
import {recipesApi} from '@/api/recipes.api';
import type {RecipeDetail} from '@/types/recipe';
import RecipeHero from '@/components/recipes/RecipeHero.vue';
import RecipeIngredients from '@/components/recipes/RecipeIngredients.vue';
import RecipeSteps from '@/components/recipes/RecipeSteps.vue';
import RecipeReviews from '@/components/reviews/RecipeReviews.vue';

const route = useRoute();
const router = useRouter();

const recipe = ref<RecipeDetail | null>(null);
const isLoading = ref(true);
const error = ref<string | null>(null);
const isFavorite = ref(false);

async function loadRecipe(slug: string) {
  isLoading.value = true;
  error.value = null;

  try {
    const data = await recipesApi.getRecipeBySlug(slug);
    recipe.value = data;
    // Обновляем title страницы
    document.title = `${data.title} | Книга Рецептов`;
  } catch (err: any) {
    if (err.response?.status === 404) {
      error.value = 'Рецепт не найден или был удален.';
    } else {
      error.value = err.response?.data?.message || 'Ошибка при загрузке рецепта.';
    }
    recipe.value = null;
  } finally {
    isLoading.value = false;
  }
}

function handleToggleFavorite() {
  isFavorite.value = !isFavorite.value;
  // TODO: интеграция с API закладок
}

async function handleReviewAdded() {
  if (recipe.value?.slug) {
    const updated = await recipesApi.getRecipeBySlug(recipe.value.slug);
    recipe.value.averageRating = updated.averageRating;
    recipe.value.ratingsCount = updated.ratingsCount;
  }
}

onMounted(() => {
  const slug = route.params.slug as string;
  if (slug) {
    loadRecipe(slug);
  }
});

// Отслеживание смены маршрута при переходе между рецептами
watch(
    () => route.params.slug,
    (newSlug) => {
      if (newSlug && typeof newSlug === 'string') {
        loadRecipe(newSlug);
      }
    },
);
</script>

<template>
  <div class="min-h-screen bg-slate-50 py-8 dark:bg-slate-950">
    <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">

      <!-- 1. Скелетон загрузки -->
      <div
          v-if="isLoading"
          class="flex flex-col gap-8 animate-pulse"
      >
        <!-- Скелетон Hero -->
        <div class="flex flex-col gap-4">
          <div class="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-10 w-3/4 rounded-xl bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-5 w-1/2 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="aspect-[16/9] w-full rounded-3xl bg-slate-200 dark:bg-slate-800"></div>
        </div>

        <!-- Скелетон характеристик -->
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div
              v-for="i in 4"
              :key="i"
              class="h-20 rounded-2xl bg-slate-200 dark:bg-slate-800"
          ></div>
        </div>

        <!-- Скелетон ингредиентов и шагов -->
        <div class="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800"></div>
        <div class="h-96 rounded-3xl bg-slate-200 dark:bg-slate-800"></div>
      </div>

      <!-- 2. Ошибка / Рецепт не найден -->
      <div
          v-else-if="error || !recipe"
          class="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
          <font-awesome-icon
              icon="triangle-exclamation"
              class="text-2xl"
          />
        </div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          {{ error || 'Не удалось загрузить данные' }}
        </h2>
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Возможно, ссылка устарела или рецепт был скрыт автором.
        </p>
        <RouterLink
            to="/recipes"
            class="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
        >
          <font-awesome-icon icon="arrow-left" />
          <span>Вернуться в каталог</span>
        </RouterLink>
      </div>

      <!-- 3. Основной контент страницы рецепта -->
      <main
          v-else
          class="flex flex-col gap-10"
      >
        <!-- Шапка: заголовок, автор, обложка, бейджи -->
        <RecipeHero
            :recipe="recipe"
            :is-favorite="isFavorite"
            @toggle-favorite="handleToggleFavorite"
        />

        <!-- Ингредиенты с динамическим масштабированием порций -->
        <RecipeIngredients
            :ingredients="recipe.ingredients"
            :base-servings="recipe.servings"
        />

        <!-- Пошаговое руководство приготовления -->
        <RecipeSteps :steps="recipe.steps" />

        <!-- Блок отзывов и интерактивной оценки -->
        <RecipeReviews
            :recipe-id="recipe.id"
            :average-rating="recipe.averageRating"
            :ratings-count="recipe.ratingsCount"
            @review-added="handleReviewAdded"
        />
      </main>

    </div>
  </div>
</template>