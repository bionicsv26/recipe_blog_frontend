<script
    setup
    lang="ts"
>
import {ref, onMounted, computed, watch} from 'vue';
import {useRoute, useRouter, RouterLink} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {useFavoritesStore} from '@/stores/favorites.store';
import {recipesApi} from '@/api/recipes.api';
import type {RecipeDetail} from '@/types/recipe';
import RecipeHero from '@/components/recipes/RecipeHero.vue';
import RecipeGallery from '@/components/recipes/RecipeGallery.vue';
import RecipeIngredients from '@/components/recipes/RecipeIngredients.vue';
import RecipeSteps from '@/components/recipes/RecipeSteps.vue';
import RecipeAuthorCard from '@/components/recipes/RecipeAuthorCard.vue';
import SimilarRecipes from '@/components/recipes/SimilarRecipes.vue';
import RecipeReviews from '@/components/reviews/RecipeReviews.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const favoritesStore = useFavoritesStore();

const recipe = ref<RecipeDetail | null>(null);
const isLoading = ref(true);
const error = ref<string | null>(null);

const isFavorite = computed(() => {
  return recipe.value ? favoritesStore.isFavorite(recipe.value.id) : false;
});

async function loadRecipe(slug: string) {
  isLoading.value = true;
  error.value = null;

  try {
    const data = await recipesApi.getRecipeBySlug(slug);
    recipe.value = data;
    document.title = `${data.title} | Книга Рецептов`;

    if (authStore.isAuthenticated) {
      await favoritesStore.checkFavoriteStatus(data.id);
    }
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

async function handleToggleFavorite() {
  if (!authStore.isAuthenticated) {
    router.push({name: 'login', query: {redirect: route.fullPath}});
    return;
  }

  if (recipe.value) {
    try {
      await favoritesStore.toggleFavorite(recipe.value.id);
    } catch (err) {
      console.error('Ошибка изменения статуса закладки:', err);
    }
  }
}

async function handleReviewAdded() {
  if (recipe.value?.slug) {
    try {
      const updated = await recipesApi.getRecipeBySlug(recipe.value.slug);
      recipe.value.averageRating = updated.averageRating;
      recipe.value.ratingsCount = updated.ratingsCount;
    } catch (err) {
      console.error('Ошибка обновления рейтингов рецепта:', err);
    }
  }
}

onMounted(() => {
  const slug = route.params.slug as string;
  if (slug) {
    loadRecipe(slug);
  }
});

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
        <div class="flex flex-col gap-4">
          <div class="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-10 w-3/4 rounded-xl bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-5 w-1/2 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="aspect-[16/9] w-full rounded-3xl bg-slate-200 dark:bg-slate-800"></div>
        </div>

        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div
              v-for="i in 4"
              :key="i"
              class="h-20 rounded-2xl bg-slate-200 dark:bg-slate-800"
          ></div>
        </div>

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
        <p class="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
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
        <!-- Шапка: заголовок, навигация, метаданные и плашки характеристик -->
        <RecipeHero
            :recipe="recipe"
            :is-favorite="isFavorite"
            @toggle-favorite="handleToggleFavorite"
        />

        <!-- Интерактивная галерея изображений блюда со слайдером и миниатюрами -->
        <RecipeGallery
            :cover-image="recipe.coverImageUrl"
            :additional-images="(recipe as any).images || []"
            :title="recipe.title"
        />

        <!-- Ингредиенты с динамическим пересчетом порций и чеклистом -->
        <RecipeIngredients
            :ingredients="recipe.ingredients"
            :base-servings="recipe.servings"
        />

        <!-- Пошаговое руководство с прогрессом и фотографиями этапов -->
        <RecipeSteps :steps="recipe.steps" />

        <!-- Карточка профиля автора рецепта -->
        <RecipeAuthorCard :author="recipe.author" />

        <!-- Блок похожих рецептов из этой же категории -->
        <SimilarRecipes :recipe-id="recipe.id" />

        <!-- Блок отзывов с модальным окном и фото блюд -->
        <RecipeReviews
            :recipe-id="recipe.id"
            :recipe-title="recipe.title"
            :average-rating="recipe.averageRating"
            :ratings-count="recipe.ratingsCount"
            @review-added="handleReviewAdded"
        />
      </main>

    </div>
  </div>
</template>