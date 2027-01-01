<script setup lang="ts">
import {computed, ref} from 'vue';
import {RouterLink} from 'vue-router';
import type {RecipeDetail, RecipeDifficulty} from '@/types/recipe';
import UserAvatar from '@/components/common/UserAvatar.vue';
import {RouteName} from '@/router/route-names';

const props = defineProps<{
  recipe: RecipeDetail;
  isFavorite?: boolean;
  pending?: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggle-favorite'): void;
}>();

const imageError = ref(false);

const totalTime = computed(() => {
  const prep = props.recipe.prepTime || 0;
  const cook = props.recipe.cookTime || 0;
  const total = prep + cook;

  if (total < 60) return `${total} мин`;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return minutes > 0 ? `${hours} ч ${minutes} мин` : `${hours} ч`;
});

const formattedDate = computed(() => {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(props.recipe.createdAt));
});

const difficultyLabel = computed(() => {
  const labels: Record<RecipeDifficulty, string> = {
    EASY: 'Легко',
    MEDIUM: 'Средне',
    HARD: 'Сложно',
  };
  return labels[props.recipe.difficulty] || 'Средне';
});
</script>

<template>
  <header class="flex flex-col gap-6">
    <!-- Навигационные крошки и категории -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <RouterLink
          :to="{name: RouteName.recipes}"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
        >
          <font-awesome-icon icon="arrow-left" />
          <span>Все рецепты</span>
        </RouterLink>
        <span class="text-slate-300 dark:text-slate-700">/</span>
        <template v-for="catItem in recipe.categories" :key="catItem.category.id">
          <span
            v-if="catItem.category"
            class="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            {{ catItem.category.name }}
          </span>
        </template>
      </div>

      <!-- Кнопка «В закладки / Избранное» -->
      <!-- Черновик не может лежать в закладках: и список, и add фильтруют по isPublished -->
      <span
        v-if="!recipe.isPublished"
        class="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
      >
        <font-awesome-icon :icon="['fas', 'pen-to-square']" />
        <span>Черновик — закладки недоступны</span>
      </span>

      <button
        v-else
        type="button"
        :disabled="pending"
        :aria-pressed="isFavorite"
        :title="isFavorite ? 'Убрать из избранного' : 'Сохранить в избранное'"
        class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:ring-offset-slate-950"
        @click="emit('toggle-favorite')"
      >
        <font-awesome-icon
          :icon="['fas', pending ? 'spinner' : 'bookmark']"
          :class="
            pending
              ? 'animate-spin text-slate-400 motion-reduce:animate-none'
              : isFavorite
                ? 'text-rose-500'
                : 'text-slate-400 dark:text-slate-500'
          "
        />
        <span>{{ isFavorite ? 'В избранном' : 'Сохранить' }}</span>
      </button>
    </div>

    <!-- Заголовок и краткое описание -->
    <div>
      <h1
        class="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-slate-100"
      >
        {{ recipe.title }}
      </h1>
      <p
        v-if="recipe.description"
        class="mt-3 text-base text-slate-600 sm:text-lg dark:text-slate-300"
      >
        {{ recipe.description }}
      </p>
    </div>

    <!-- Мета-плашка автора и публикации -->
    <div
      class="flex flex-wrap items-center justify-between gap-4 border-y border-slate-100 py-4 dark:border-slate-800"
    >
      <div class="flex items-center gap-3">
        <UserAvatar
          :src="recipe.author?.profile?.avatarUrl"
          :name="recipe.author?.profile?.username"
          size="lg"
          :ring="2"
        />
        <div>
          <div class="text-sm font-bold text-slate-900 dark:text-slate-100">
            {{ recipe.author?.profile?.username || 'Аноним' }}
          </div>
          <div class="text-xs text-slate-500 dark:text-slate-400">
            Опубликовано {{ formattedDate }}
          </div>
        </div>
      </div>

      <div class="flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
        <span class="inline-flex items-center gap-1.5" title="Рейтинг">
          <font-awesome-icon icon="star" class="text-amber-400 text-sm" />
          <strong class="text-slate-900 dark:text-slate-100">{{
            Number(recipe.averageRating || 0).toFixed(1)
          }}</strong>
          ({{ recipe.ratingsCount }})
        </span>
        <span class="inline-flex items-center gap-1.5" title="Просмотры">
          <font-awesome-icon icon="eye" />
          {{ recipe.viewsCount }}
        </span>
      </div>
    </div>

    <!-- Главная обложка -->
    <div
      class="relative aspect-[16/9] w-full overflow-hidden rounded-3xl bg-slate-100 shadow-sm dark:bg-slate-800"
    >
      <img
        v-if="recipe.coverImageUrl && !imageError"
        :src="recipe.coverImageUrl"
        :alt="recipe.title"
        class="h-full w-full object-cover"
        @error="imageError = true"
      />
      <div
        v-else
        class="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 dark:from-slate-800 dark:to-slate-900 dark:text-slate-600"
      >
        <font-awesome-icon icon="utensils" class="text-5xl" />
        <span class="text-sm font-medium">Фото рецепта отсутствует</span>
      </div>
    </div>

    <!-- Ключевые карточки характеристик блюда -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      <div
        class="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center dark:border-slate-800 dark:bg-slate-900"
      >
        <font-awesome-icon
          icon="clock"
          class="mb-1.5 text-lg text-emerald-600 dark:text-emerald-400"
        />
        <span class="text-xs text-slate-500 dark:text-slate-400">Общее время</span>
        <span class="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">{{
          totalTime
        }}</span>
      </div>

      <div
        class="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center dark:border-slate-800 dark:bg-slate-900"
      >
        <font-awesome-icon
          icon="fire"
          class="mb-1.5 text-lg text-emerald-600 dark:text-emerald-400"
        />
        <span class="text-xs text-slate-500 dark:text-slate-400">Сложность</span>
        <span class="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">{{
          difficultyLabel
        }}</span>
      </div>

      <div
        class="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center dark:border-slate-800 dark:bg-slate-900"
      >
        <font-awesome-icon
          icon="users"
          class="mb-1.5 text-lg text-emerald-600 dark:text-emerald-400"
        />
        <span class="text-xs text-slate-500 dark:text-slate-400">Базовые порции</span>
        <span class="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100"
          >{{ recipe.servings }} порц.</span
        >
      </div>

      <div
        class="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center dark:border-slate-800 dark:bg-slate-900"
      >
        <font-awesome-icon
          icon="hourglass-half"
          class="mb-1.5 text-lg text-emerald-600 dark:text-emerald-400"
        />
        <span class="text-xs text-slate-500 dark:text-slate-400">Готовка</span>
        <span class="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100"
          >{{ recipe.cookTime }} мин</span
        >
      </div>
    </div>
  </header>
</template>
