<script setup lang="ts">
import {ref, onMounted, onUnmounted, computed, watch} from 'vue';
import {useRoute, useRouter, RouterLink} from 'vue-router';
import {useAbility} from '@casl/vue';
import {useAuthStore} from '@/stores/auth.store';
import {useFavoritesStore} from '@/stores/favorites.store';
import {recipesApi} from '@/api/recipes.api';
import {Action, subject} from '@/plugins/casl';
import RecipeHero from '@/components/recipes/RecipeHero.vue';
import RecipeGallery from '@/components/recipes/RecipeGallery.vue';
import RecipeIngredients from '@/components/recipes/RecipeIngredients.vue';
import RecipeSteps from '@/components/recipes/RecipeSteps.vue';
import RecipeAuthorCard from '@/components/recipes/RecipeAuthorCard.vue';
import SimilarRecipes from '@/components/recipes/SimilarRecipes.vue';
import RecipeReviews from '@/components/reviews/RecipeReviews.vue';
import type {RecipeDetail} from '@/types/recipe';
import {getErrorStatus} from '@/api/error';
import {useConfirm} from '@/composables/useConfirm';
import {useToast} from '@/composables/useToast';
import {reportError, runAction} from '@/api/error-reporting';
import RecipePublishToggle from '@/components/recipes/RecipePublishToggle.vue';
import {RouteName} from '@/router/route-names';

const confirm = useConfirm();

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const favoritesStore = useFavoritesStore();
const caslAbility = useAbility();
const can = caslAbility.can.bind(caslAbility);

const recipe = ref<RecipeDetail | null>(null);
const isLoading = ref(true);
const isDeleting = ref(false);
const error = ref<string | null>(null);

const isFavorite = computed(() => {
  return recipe.value ? favoritesStore.isFavorite(recipe.value.id) : false;
});

const canEditRecipe = computed(() => {
  if (!recipe.value) return false;
  return can(
    Action.Update,
    subject('Recipe', {
      ...recipe.value,
      authorId: recipe.value.author?.id,
    }),
  );
});

const canDeleteRecipe = computed(() => {
  if (!recipe.value) return false;
  return can(
    Action.Delete,
    subject('Recipe', {
      ...recipe.value,
      authorId: recipe.value.author?.id,
    }),
  );
});

const galleryImages = computed(() => {
  if (!recipe.value?.steps) return [];
  return recipe.value.steps.map((s) => s.imageUrl).filter((url): url is string => Boolean(url));
});

let currentRequestSlug = '';

async function loadRecipe(slug: string) {
  currentRequestSlug = slug;
  isLoading.value = true;
  error.value = null;

  try {
    const data = await recipesApi.getRecipeBySlug(slug);
    if (currentRequestSlug !== slug) return;

    recipe.value = data;
    document.title = `${data.title} | Книга Рецептов`;

    if (authStore.isAuthenticated) {
      await favoritesStore.checkFavoriteStatus(data.id);
    }
  } catch (err: unknown) {
    if (currentRequestSlug !== slug) return;

    error.value =
      getErrorStatus(err) === 404
        ? 'Рецепт не найден или был удален.'
        : reportError(err, {fallback: 'Ошибка при загрузке рецепта.', channel: 'inline'});
    recipe.value = null;
  } finally {
    if (currentRequestSlug === slug) {
      isLoading.value = false;
    }
  }
}

async function handleToggleFavorite() {
  if (!authStore.isAuthenticated) {
    void router.push({name: RouteName.login, query: {redirect: route.fullPath}});
    return;
  }

  const recipeId = recipe.value?.id;
  if (!recipeId) return;

  await runAction(() => favoritesStore.toggleFavorite(recipeId), {
    fallback: 'Не удалось изменить статус закладки',
  });
}

async function handleReviewAdded(stats?: {averageRating: number; ratingsCount: number}) {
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

  const confirmed = await confirm.danger({
    title: 'Удалить рецепт?',
    message: 'Рецепт будет удалён безвозвратно. Это действие нельзя отменить.',
  });
  if (!confirmed) return;

  const recipeId = recipe.value?.id;
  if (!recipeId) return;

  const res = await runAction(() => recipesApi.deleteRecipe(recipeId), {
    fallback: 'Не удалось удалить рецепт',
    loading: isDeleting,
  });
  if (!res.ok) return;

  useToast().success('Рецепт удалён');
  void router.push({name: RouteName.recipes});
}

async function handlePublishChange(value: boolean) {
  const current = recipe.value;
  if (!current || current.isPublished === value) return;

  current.isPublished = value;

  // Счётчик автора приходит внутри ответа рецепта и сам не обновится.
  if (current.author) {
    current.author.recipesCount = Math.max(0, current.author.recipesCount + (value ? 1 : -1));
  }

  // Список закладок и checkStatus фильтруют по isPublished: снятый с публикации
  // рецепт из него исчезает, поэтому флаг обязан пересчитаться сразу.
  await favoritesStore.checkFavoriteStatus(current.id);
}

onMounted(() => {
  const slug = route.params.slug as string;
  if (slug) {
    void loadRecipe(slug);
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
      void loadRecipe(newSlug);
    }
  },
);

watch(
  () => recipe.value?.id,
  (id) => {
    if (id) void favoritesStore.checkFavoriteStatus(id);
  },
  {immediate: true},
);
</script>

<template>
  <div class="min-h-screen bg-slate-50 py-8 dark:bg-slate-950">
    <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
      <!-- 1. Скелетон загрузки -->
      <div v-if="isLoading" class="flex flex-col gap-8 animate-pulse">
        <div class="flex flex-col gap-4">
          <div class="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
          <div class="h-10 w-3/4 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div class="h-5 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
          <div class="aspect-[16/9] w-full rounded-3xl bg-slate-200 dark:bg-slate-800" />
        </div>

        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div v-for="i in 4" :key="i" class="h-20 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>

        <div class="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800" />
        <div class="h-96 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      </div>

      <!-- 2. Ошибка / Рецепт не найден -->
      <div
        v-else-if="error || !recipe"
        class="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div
          class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
        >
          <font-awesome-icon :icon="['fas', 'triangle-exclamation']" class="text-2xl" />
        </div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          {{ error || 'Не удалось загрузить данные' }}
        </h2>
        <p class="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          Возможно, ссылка устарела или рецепт был скрыт автором.
        </p>
        <RouterLink
          :to="{name: RouteName.recipes}"
          class="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
        >
          <font-awesome-icon :icon="['fas', 'arrow-left']" />
          <span>Вернуться в каталог</span>
        </RouterLink>
      </div>

      <!-- 3. Основной контент страницы рецепта -->
      <main v-else class="flex flex-col gap-10">
        <!-- Панель управления через CASL -->
        <div
          v-if="canEditRecipe || canDeleteRecipe"
          class="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20"
        >
          <div
            class="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300"
          >
            <font-awesome-icon :icon="['fas', 'shield-halved']" />
            <span>Управление рецептом</span>
          </div>

          <div class="flex items-center gap-2">
            <RecipePublishToggle
              v-if="canEditRecipe"
              :recipe-id="recipe.id"
              :is-published="recipe.isPublished"
              @update:is-published="handlePublishChange"
            />
            <RouterLink
              v-if="canEditRecipe"
              :to="{name: RouteName.recipeEdit, params: {slug: recipe.slug}}"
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
                :class="{'animate-spin': isDeleting}"
              />
              <span>Удалить</span>
            </button>
          </div>
        </div>

        <RecipeHero
          :recipe="recipe"
          :is-favorite="isFavorite"
          :pending="favoritesStore.isPending(recipe.id)"
          @toggle-favorite="handleToggleFavorite"
        />

        <RecipeGallery
          :cover-image="recipe.coverImageUrl"
          :additional-images="galleryImages"
          :title="recipe.title"
        />

        <RecipeIngredients :ingredients="recipe.ingredients" :base-servings="recipe.servings" />

        <RecipeSteps :steps="recipe.steps" />

        <RecipeAuthorCard :author="recipe.author" />

        <SimilarRecipes :recipe-id="recipe.id" />

        <RecipeReviews
          :recipe-id="recipe.id"
          :recipe-title="recipe.title"
          :average-rating="Number(recipe.averageRating || 0)"
          :ratings-count="recipe.ratingsCount"
          @review-added="handleReviewAdded"
        />
      </main>
    </div>
  </div>
</template>
