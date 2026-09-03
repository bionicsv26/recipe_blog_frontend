<template>
  <section class="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <!-- Шапка и фильтры по статусу -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 dark:border-slate-800">
      <div>
        <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">
          Модерация рецептов
        </h2>
        <p class="text-xs text-slate-500">
          Всего в системе: {{ totalRecipes }}
        </p>
      </div>

      <!-- Фильтры статуса публикации -->
      <div class="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
            :class="statusFilter === 'all'
            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'"
            @click="setStatusFilter('all')"
        >
          Все
        </button>
        <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
            :class="statusFilter === 'published'
            ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-400'
            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'"
            @click="setStatusFilter('published')"
        >
          Опубликованные
        </button>
        <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
            :class="statusFilter === 'drafts'
            ? 'bg-white text-amber-700 shadow-sm dark:bg-slate-700 dark:text-amber-400'
            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'"
            @click="setStatusFilter('drafts')"
        >
          Черновики / Скрытые
        </button>
      </div>
    </div>

    <!-- Индикатор загрузки -->
    <div
        v-if="isLoading"
        class="flex justify-center py-12"
    >
      <font-awesome-icon
          :icon="['fas', 'spinner']"
          class="animate-spin text-2xl text-orange-600"
      />
    </div>

    <!-- Список пуст -->
    <div
        v-else-if="filteredRecipes.length === 0"
        class="py-12 text-center text-xs text-slate-500"
    >
      Рецепты не найдены по выбранным критериям.
    </div>

    <!-- Таблица рецептов -->
    <div
        v-else
        class="overflow-x-auto"
    >
      <table class="w-full text-left text-xs">
        <thead class="border-b border-slate-100 text-slate-400 dark:border-slate-800">
          <tr>
            <th class="pb-3 font-semibold">Блюдо</th>
            <th class="pb-3 font-semibold">Автор</th>
            <th class="pb-3 font-semibold">Дата</th>
            <th class="pb-3 font-semibold">Статус</th>
            <th class="pb-3 text-right font-semibold">Действия</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          <tr
              v-for="recipe in filteredRecipes"
              :key="recipe.id"
              class="group"
          >
            <!-- Обложка и название -->
            <td class="py-3 pr-4">
              <div class="flex items-center gap-3">
                <img
                    v-if="recipe.coverImageUrl"
                    :src="recipe.coverImageUrl"
                    :alt="recipe.title"
                    class="h-10 w-14 rounded-lg object-cover"
                />
                <div
                    v-else
                    class="flex h-10 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800"
                >
                  <font-awesome-icon
                      :icon="['fas', 'utensils']"
                      class="text-xs"
                  />
                </div>
                <div class="flex flex-col">
                  <RouterLink
                      :to="`/recipes/${recipe.slug}`"
                      class="font-semibold text-slate-900 hover:text-orange-600 dark:text-slate-100 dark:hover:text-orange-400"
                  >
                    {{ recipe.title }}
                  </RouterLink>
                  <span class="text-[11px] text-slate-400">/recipes/{{
                      recipe.slug
                    }}</span>
                </div>
              </div>
            </td>

            <!-- Автор -->
            <td class="py-3 pr-4 text-slate-600 dark:text-slate-300">
              <div class="flex items-center gap-2">
                <span class="font-medium">{{ recipe.author.username }}</span>
                <span class="text-[10px] uppercase text-slate-400">({{
                    recipe.author.role
                  }})</span>
              </div>
            </td>

            <!-- Дата создания -->
            <td class="py-3 pr-4 text-slate-500 dark:text-slate-400">
              {{ formatDate(recipe.createdAt) }}
            </td>

            <!-- Переключатель публикации -->
            <td class="py-3 pr-4">
              <button
                  type="button"
                  :disabled="updatingId === recipe.id"
                  class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all"
                  :class="recipe.isPublished
                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300'"
                  @click="togglePublishStatus(recipe)"
              >
                <font-awesome-icon
                    v-if="updatingId === recipe.id"
                    :icon="['fas', 'spinner']"
                    class="animate-spin text-[10px]"
                />
                <span
                    v-else
                    class="h-1.5 w-1.5 rounded-full"
                    :class="recipe.isPublished ? 'bg-emerald-500' : 'bg-amber-500'"
                ></span>
                <span>{{
                    recipe.isPublished ? 'Опубликован' : 'Черновик'
                  }}</span>
              </button>
            </td>

            <!-- Кнопки действий -->
            <td class="py-3 text-right">
              <div class="inline-flex items-center gap-1">
                <RouterLink
                    :to="`/recipes/${recipe.slug}/edit`"
                    class="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    title="Редактировать"
                >
                  <font-awesome-icon
                      :icon="['fas', 'pen']"
                      class="text-xs"
                  />
                </RouterLink>

                <button
                    type="button"
                    :disabled="deletingId === recipe.id"
                    class="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                    title="Удалить рецепт"
                    @click="deleteRecipe(recipe)"
                >
                  <font-awesome-icon
                      :icon="deletingId === recipe.id ? ['fas', 'spinner'] : ['fas', 'trash']"
                      class="text-xs"
                      :class="{ 'animate-spin': deletingId === recipe.id }"
                  />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Пагинация -->
    <div
        v-if="totalPages > 1"
        class="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800"
    >
      <button
          type="button"
          :disabled="page <= 1"
          class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          @click="loadRecipes(page - 1)"
      >
        Назад
      </button>
      <span class="text-xs text-slate-500">
        Страница {{ page }} из {{ totalPages }}
      </span>
      <button
          type="button"
          :disabled="page >= totalPages"
          class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          @click="loadRecipes(page + 1)"
      >
        Вперед
      </button>
    </div>
  </section>
</template>

<script
    setup
    lang="ts"
>
import {ref, computed, onMounted} from 'vue';
import {RouterLink} from 'vue-router';
import apiClient from '@/api/client';
import type {RecipeSummary} from '@/types/recipe';

interface AdminRecipeItem extends RecipeSummary {
  isPublished: boolean;
  createdAt: string;
}

type StatusFilter = 'all' | 'published' | 'drafts';

const recipes = ref<AdminRecipeItem[]>([]);
const isLoading = ref(false);
const updatingId = ref<string | null>(null);
const deletingId = ref<string | null>(null);

const page = ref(1);
const totalPages = ref(1);
const totalRecipes = ref(0);
const statusFilter = ref<StatusFilter>('all');

const filteredRecipes = computed(() => {
  if (statusFilter.value === 'published') {
    return recipes.value.filter((r) => r.isPublished);
  }
  if (statusFilter.value === 'drafts') {
    return recipes.value.filter((r) => !r.isPublished);
  }
  return recipes.value;
});

function setStatusFilter(filter: StatusFilter) {
  statusFilter.value = filter;
}

async function loadRecipes(targetPage = 1) {
  isLoading.value = true;
  try {
    const res = await apiClient.get<{
      data: AdminRecipeItem[];
      meta: { page: number; totalPages: number; total: number };
    }>('/recipes', {
      params: {
        page: targetPage,
        limit: 10,
        includeUnpublished: true,
      },
    });

    recipes.value = res.data.data;
    page.value = res.data.meta.page;
    totalPages.value = res.data.meta.totalPages;
    totalRecipes.value = res.data.meta.total;
  } catch (err) {
    console.error('Ошибка загрузки рецептов для админ-панели:', err);
  } finally {
    isLoading.value = false;
  }
}

async function togglePublishStatus(recipe: AdminRecipeItem) {
  updatingId.value = recipe.id;
  const newStatus = !recipe.isPublished;

  try {
    await apiClient.patch(`/recipes/${recipe.slug}`, {
      isPublished: newStatus,
    });
    recipe.isPublished = newStatus;
  } catch (err: any) {
    alert(err.response?.data?.message || 'Не удалось обновить статус публикации');
  } finally {
    updatingId.value = null;
  }
}

async function deleteRecipe(recipe: AdminRecipeItem) {
  if (!window.confirm(`Вы уверены, что хотите удалить рецепт «${recipe.title}»?`)) return;

  deletingId.value = recipe.id;
  try {
    await apiClient.delete(`/recipes/${recipe.id}`);
    recipes.value = recipes.value.filter((r) => r.id !== recipe.id);
    totalRecipes.value = Math.max(0, totalRecipes.value - 1);
  } catch (err: any) {
    alert(err.response?.data?.message || 'Не удалось удалить рецепт');
  } finally {
    deletingId.value = null;
  }
}

function formatDate(dateStr?: string) {
  if (!dateStr) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr));
}

onMounted(() => {
  loadRecipes(1);
});
</script>