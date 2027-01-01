<script setup lang="ts">
import {ref, onMounted, computed} from 'vue';
import {RouterLink} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {recipesApi} from '@/api/recipes.api';
import type {MyRecipe} from '@/types/recipe';
import {useConfirm} from '@/composables/useConfirm';
import {runAction} from '@/api/error-reporting';
import {RouteName} from '@/router/route-names';

const confirm = useConfirm();

const authStore = useAuthStore();

const recipes = ref<MyRecipe[]>([]);
const isLoading = ref(true);
const error = ref<string | null>(null);
const activeFilter = ref<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
const isDeletingId = ref<string | null>(null);

async function loadMyRecipes() {
  if (!authStore.user?.id) return;

  error.value = null;

  const res = await runAction(() => recipesApi.getMyRecipes(), {
    fallback: 'Не удалось загрузить ваши рецепты',
    channel: 'inline',
    loading: isLoading,
  });

  if (!res.ok) {
    error.value = res.message;
    return;
  }

  recipes.value = res.data;
}

const filteredRecipes = computed(() => {
  if (activeFilter.value === 'ALL') return recipes.value;
  return recipes.value.filter((r) =>
    activeFilter.value === 'PUBLISHED' ? r.isPublished : !r.isPublished,
  );
});

const publishedCount = computed(() => recipes.value.filter((r) => r.isPublished).length);
const draftCount = computed(() => recipes.value.filter((r) => !r.isPublished).length);

async function handleDelete(recipe: MyRecipe) {
  const confirmed = await confirm.danger({
    title: 'Удалить рецепт?',
    message: `Рецепт «${recipe.title}» будет удалён без возможности восстановления.`,
  });
  if (!confirmed) return;

  const res = await runAction(() => recipesApi.deleteRecipe(recipe.id), {
    fallback: 'Ошибка при удалении рецепта',
    loading: (busy) => (isDeletingId.value = busy ? recipe.id : null),
  });
  if (!res.ok) return;

  recipes.value = recipes.value.filter((r) => r.id !== recipe.id);
}

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr));
}

onMounted(() => {
  void loadMyRecipes();
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Шапка страницы -->
    <div
      class="flex flex-col gap-4 border-b border-gray-100 pb-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h1 class="text-xl font-bold text-gray-900">Мои рецепты</h1>
        <p class="mt-0.5 text-xs text-gray-500">
          Управление вашими кулинарными публикациями и черновиками
        </p>
      </div>

      <RouterLink
        :to="{name: RouteName.recipeCreate}"
        class="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-orange-700 active:scale-95"
      >
        <font-awesome-icon :icon="['fas', 'plus']" />
        <span>Добавить рецепт</span>
      </RouterLink>
    </div>

    <!-- Фильтр по статусам -->
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
        :class="
          activeFilter === 'ALL'
            ? 'bg-orange-50 text-orange-600 font-semibold'
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        "
        @click="activeFilter = 'ALL'"
      >
        Все ({{ recipes.length }})
      </button>
      <button
        type="button"
        class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
        :class="
          activeFilter === 'PUBLISHED'
            ? 'bg-orange-50 text-orange-600 font-semibold'
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        "
        @click="activeFilter = 'PUBLISHED'"
      >
        Опубликованные ({{ publishedCount }})
      </button>
      <button
        type="button"
        class="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
        :class="
          activeFilter === 'DRAFT'
            ? 'bg-orange-50 text-orange-600 font-semibold'
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        "
        @click="activeFilter = 'DRAFT'"
      >
        Черновики ({{ draftCount }})
      </button>
    </div>

    <!-- Состояние ошибки -->
    <div
      v-if="error"
      class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700"
    >
      {{ error }}
    </div>

    <!-- 1. Скелетон загрузки -->
    <div v-if="isLoading" class="flex flex-col gap-4">
      <div v-for="i in 4" :key="i" class="flex h-24 w-full animate-pulse rounded-2xl bg-gray-100" />
    </div>

    <!-- 2. Таблица / Список рецептов -->
    <div v-else-if="filteredRecipes.length > 0" class="flex flex-col divide-y divide-gray-100">
      <div
        v-for="recipe in filteredRecipes"
        :key="recipe.id"
        class="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
      >
        <!-- Превью и заголовок -->
        <div class="flex items-center gap-4">
          <div class="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-100">
            <img
              v-if="recipe.coverImageUrl"
              :src="recipe.coverImageUrl"
              :alt="recipe.title"
              class="h-full w-full object-cover"
            />
            <div v-else class="flex h-full w-full items-center justify-center text-gray-400">
              <font-awesome-icon :icon="['fas', 'utensils']" class="text-lg" />
            </div>
          </div>

          <div class="flex flex-col">
            <RouterLink
              :to="{name: RouteName.recipeDetail, params: {slug: recipe.slug}}"
              class="text-sm font-bold text-gray-900 transition-colors hover:text-orange-600"
            >
              {{ recipe.title }}
            </RouterLink>

            <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span>{{ formatDate(recipe.createdAt) }}</span>
              <span>•</span>
              <span class="flex items-center gap-1">
                <font-awesome-icon :icon="['fas', 'clock']" class="text-[10px]" />
                {{ (recipe.prepTime || 0) + (recipe.cookTime || 0) }} мин
              </span>
              <span>•</span>
              <span class="flex items-center gap-1 text-amber-500 font-semibold">
                <font-awesome-icon :icon="['fas', 'star']" class="text-[10px]" />
                {{ (recipe.averageRating || 0).toFixed(1) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Кнопки действий -->
        <div class="flex items-center gap-2 self-end sm:self-center">
          <RouterLink
            :to="{name: RouteName.recipeEdit, params: {slug: recipe.slug}}"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900"
            title="Редактировать рецепт"
          >
            <font-awesome-icon :icon="['fas', 'pen-to-square']" class="text-xs" />
          </RouterLink>

          <button
            type="button"
            :disabled="isDeletingId === recipe.id"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-rose-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
            title="Удалить рецепт"
            @click="handleDelete(recipe)"
          >
            <font-awesome-icon
              v-if="isDeletingId === recipe.id"
              :icon="['fas', 'spinner']"
              class="animate-spin text-xs"
            />
            <font-awesome-icon v-else :icon="['fas', 'trash']" class="text-xs" />
          </button>
        </div>
      </div>
    </div>

    <!-- 3. Пустое состояние -->
    <div
      v-else
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 py-12 text-center"
    >
      <div
        class="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"
      >
        <font-awesome-icon :icon="['fas', 'book-open']" class="text-xl" />
      </div>
      <h3 class="mt-3 text-sm font-bold text-gray-900">У вас пока нет рецептов</h3>
      <p class="mt-1 max-w-xs text-xs text-gray-500">
        Поделитесь своим авторским блюдом с сообществом прямо сейчас!
      </p>
      <RouterLink
        :to="{name: RouteName.recipeCreate}"
        class="mt-4 inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-700"
      >
        <font-awesome-icon :icon="['fas', 'plus']" />
        <span>Создать первый рецепт</span>
      </RouterLink>
    </div>
  </div>
</template>
