<script
    setup
    lang="ts"
>
import {ref, onMounted, onUnmounted, computed, watch} from 'vue';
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
const isDeleting = ref(false);
const error = ref<string | null>(null);

const isFavorite = computed(() => {
  return recipe.value ? favoritesStore.isFavorite(recipe.value.id) : false;
});

// Проверка прав CASL / Ролей на управление данным рецептом
const canEditRecipe = computed(() => {
  if (!authStore.isAuthenticated || !recipe.value) return false;
  const user = authStore.user;
  if (!user) return false;

  // Администратор или автор рецепта
  return user.role === 'ADMIN' || user.id === recipe.value.author?.id;
});

const canDeleteRecipe = computed(() => {
  if (!authStore.isAuthenticated || !recipe.value) return false;
  const user = authStore.user;
  if (!user) return false;

  // Администратор, модератор или автор рецепта
  return (
      user.role === 'ADMIN' ||
      user.role === 'MODERATOR' ||
      user.id === recipe.value.author?.id
  );
});

// Дополнительные фото блюда (из шагов приготовления)
const galleryImages = computed(() => {
  if (!recipe.value?.steps) return [];
  return recipe.value.steps
      .map((s) => s.imageUrl)
      .filter((url): url is string => Boolean(url));
});

let currentRequestSlug = '';

async function loadRecipe(slug: string) {
  currentRequestSlug = slug;
  isLoading.value = true;
  error.value = null;

  try {
    const data = await recipesApi.getRecipeBySlug(slug);

    // Защита от race condition при быстром переходе по ссылкам
    if (currentRequestSlug !== slug) return;

    recipe.value = data;
    document.title = `${data.title} | Книга Рецептов`;

    if (authStore.isAuthenticated) {
      await favoritesStore.checkFavoriteStatus(data.id);
    }
  } catch (err: any) {
    if (currentRequestSlug !== slug) return;

    if (err.response?.status === 404) {
      error.value = 'Рецепт не найден или был удален.';
    } else {
      error.value = err.response?.data?.message || 'Ошибка при загрузке рецепта.';
    }
    recipe.value = null;
  } finally {
    if (currentRequestSlug === slug) {
      isLoading.value = false;
    }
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

async function handleReviewAdded(stats?: {
  averageRating: number;
  ratingsCount: number
}) {
  if (!recipe.value) return;

  if (stats) {
    recipe.value.averageRating = stats.averageRating;
    recipe.value.ratingsCount = stats.ratingsCount;
  } else if (recipe.value.slug) {
    await loadRecipe(recipe.value.slug);
  }
}

async function handleDeleteRecipe() {
  if (!recipe.value) return;

  const confirmed = window.confirm(
      'Вы уверены, что хотите безвозвратно удалить этот рецепт?',
  );
  if (!confirmed) return;

  isDeleting.value = true;
  try {
    await recipesApi.deleteRecipe(recipe.value.id);
    router.push({path: '/recipes', query: {deleted: 'true'}});
  } catch (err: any) {
    alert(err.response?.data?.message || 'Не удалось удалить рецепт');
  } finally {
    isDeleting.value = false;
  }
}

onMounted(() => {
  const slug = route.params.slug as string;
  if (slug) {
    loadRecipe(slug);
  }
});

onUnmounted(() => {
  document.title = 'Книга Рецептов';
});

watch(
    () => route.params.slug,
    (newSlug) => {
      if (newSlug && typeof newSlug === 'string') {
        window.scrollTo({top: 0, behavior: 'smooth'});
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
              :icon="['fas', 'triangle-exclamation']"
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
          <font-awesome-icon :icon="['fas', 'arrow-left']" />
          <span>Вернуться в каталог</span>
        </RouterLink>
      </div>

      <!-- 3. Основной контент страницы рецепта -->
      <main
          v-else
          class="flex flex-col gap-10"
      >
        <!-- Панель действий автора/модератора -->
        <div
            v-if="canEditRecipe || canDeleteRecipe"
            class="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20"
        >
          <div class="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
            <font-awesome-icon :icon="['fas', 'shield-halved']" />
            <span>Панель управления рецептом</span>
          </div>

          <div class="flex items-center gap-2">
            <RouterLink
                v-if="canEditRecipe"
                :to="`/recipes/${recipe.slug}/edit`"
                class="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-sm transition-colors hover:bg-amber-50 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
            >
              <font-awesome-icon :icon="['fas', 'pen-to-square']" />
              <span>Редактировать</span>
            </RouterLink>

            <button
                v-if="canDeleteRecipe"
                type="button"
                :disabled="isDeleting"
                class="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 disabled:opacity-50"
                @click="handleDeleteRecipe"
            >
              <font-awesome-icon
                  :icon="isDeleting ? ['fas', 'spinner'] : ['fas', 'trash']"
                  :class="{ 'animate-spin': isDeleting }"
              />
              <span>Удалить</span>
            </button>
          </div>
        </div>

        <!-- Шапка: заголовок, навигация, метаданные и плашки характеристик -->
        <RecipeHero
            :recipe="recipe"
            :is-favorite="isFavorite"
            @toggle-favorite="handleToggleFavorite"
        />

        <!-- Интерактивная галерея изображений блюда со слайдером и миниатюрами -->
        <RecipeGallery
            :cover-image="recipe.coverImageUrl"
            :additional-images="galleryImages"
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