<template>
  <section
    class="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
  >
    <!-- Шапка и фильтры по статусу -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 dark:border-slate-800"
    >
      <div>
        <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">Модерация рецептов</h2>
        <p class="text-xs text-slate-500">Найдено: {{ totalRecipes }}</p>
      </div>

      <!-- Фильтры статуса публикации -->
      <div class="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
          :class="
            statusFilter === 'all'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          "
          @click="setStatusFilter('all')"
        >
          Все
        </button>
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
          :class="
            statusFilter === 'published'
              ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-400'
              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          "
          @click="setStatusFilter('published')"
        >
          Опубликованные
        </button>
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
          :class="
            statusFilter === 'drafts'
              ? 'bg-white text-amber-700 shadow-sm dark:bg-slate-700 dark:text-amber-400'
              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          "
          @click="setStatusFilter('drafts')"
        >
          Черновики / Скрытые
        </button>
      </div>
    </div>
    <AdminRecipeFilters
      v-model:author-id="authorId"
      v-model:created-from="createdFrom"
      v-model:created-to="createdTo"
      :authors="authors"
      :disabled="isLoading"
      @reset="resetFilters"
    />

    <!-- Индикатор загрузки -->
    <div v-if="isLoading" class="flex justify-center py-12">
      <font-awesome-icon :icon="['fas', 'spinner']" class="animate-spin text-2xl text-orange-600" />
    </div>

    <!-- Список пуст -->
    <div v-else-if="recipes.length === 0" class="py-12 text-center text-xs text-slate-500">
      Рецепты не найдены по выбранным критериям.
    </div>

    <div ref="listAnchor" class="scroll-mt-24">
      <BasePagination
        v-if="totalPages > 1"
        compact
        :page="page"
        :total-pages="totalPages"
        :disabled="isLoading"
        class="mb-4"
        @update:page="handlePageChange"
      />
    </div>

    <LoadError v-if="loadError" :message="loadError" @retry="loadRecipes(page)" />

    <!-- Таблица рецептов -->
    <div v-else class="overflow-x-auto">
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
          <tr v-for="recipe in recipes" :key="recipe.id" class="group">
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
                  <font-awesome-icon :icon="['fas', 'utensils']" class="text-xs" />
                </div>
                <div class="flex flex-col">
                  <RouterLink
                    :to="{name: RouteName.recipeDetail, params: {slug: recipe.slug}}"
                    class="font-semibold text-slate-900 hover:text-orange-600 dark:text-slate-100 dark:hover:text-orange-400"
                  >
                    {{ recipe.title }}
                  </RouterLink>
                  <span class="text-[11px] text-slate-400">/recipes/{{ recipe.slug }}</span>
                </div>
              </div>
            </td>

            <!-- Автор -->
            <td class="py-3 pr-4 text-slate-600 dark:text-slate-300">
              <div class="flex items-center gap-2">
                <span class="font-medium">{{ recipe.author.profile?.username || 'Аноним' }}</span>
                <span class="text-[10px] uppercase text-slate-400">({{ recipe.author.role }})</span>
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
                :class="
                  recipe.isPublished
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300'
                "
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
                />
                <span>{{ recipe.isPublished ? 'Опубликован' : 'Черновик' }}</span>
              </button>
            </td>

            <!-- Кнопки действий -->
            <td class="py-3 text-right">
              <div class="inline-flex items-center gap-1">
                <RouterLink
                  :to="{name: RouteName.recipeEdit, params: {slug: recipe.slug}}"
                  class="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  title="Редактировать"
                >
                  <font-awesome-icon :icon="['fas', 'pen']" class="text-xs" />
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
                    :class="{'animate-spin': deletingId === recipe.id}"
                  />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Пагинация -->
    <BasePagination
      v-if="totalPages > 1"
      :page="page"
      :total-pages="totalPages"
      :total="totalRecipes"
      :limit="PAGE_SIZE"
      :disabled="isLoading"
      @update:page="handlePageChange"
    />
  </section>
</template>

<script setup lang="ts">
import {ref, onMounted, onUnmounted, watch} from 'vue';
import {RouterLink} from 'vue-router';
import apiClient from '@/api/client';
import type {Schema} from '@/types/api';
import {useConfirm} from '@/composables/useConfirm';
import {runAction} from '@/api/error-reporting';
import LoadError from '@/components/common/LoadError.vue';
import BasePagination from '@/components/common/BasePagination.vue';
import AdminRecipeFilters, {
  type AdminAuthorOption,
} from '@/components/admin/AdminRecipeFilters.vue';
import {scrollToListTop} from '@/utils/scroll-to-anchor';
import {currentTzOffset} from '@/utils/timezone';
import {RouteName} from '@/router/route-names';

const confirm = useConfirm();

type AdminRecipeItem = Schema<'AdminRecipeListResponseDto'>['items'][number];
type StatusFilter = 'all' | 'published' | 'drafts';

const recipes = ref<AdminRecipeItem[]>([]);
const authors = ref<AdminAuthorOption[]>([]);
const isLoading = ref(false);
const updatingId = ref<string | null>(null);
const deletingId = ref<string | null>(null);

const page = ref(1);
const totalPages = ref(1);
const totalRecipes = ref(0);

const statusFilter = ref<StatusFilter>('all');
const authorId = ref<string | null>(null);
const createdFrom = ref('');
const createdTo = ref('');

const loadError = ref<string | null>(null);
const PAGE_SIZE = 10;
const listAnchor = ref<HTMLElement | null>(null);

function setStatusFilter(filter: StatusFilter) {
  statusFilter.value = filter;
}

async function handlePageChange(target: number) {
  if (target === page.value) return;
  await loadRecipes(target);
  scrollToListTop(listAnchor.value);
}

function resetFilters() {
  authorId.value = null;
  createdFrom.value = '';
  createdTo.value = '';
}

async function loadRecipes(targetPage = 1) {
  loadError.value = null;

  const res = await runAction(
    () =>
      apiClient.get<Schema<'AdminRecipeListResponseDto'>>('/admin/recipes', {
        params: {
          page: targetPage,
          limit: PAGE_SIZE,
          status: statusFilter.value,
          tzOffset: currentTzOffset(),
          ...(authorId.value && {authorId: authorId.value}),
          ...(createdFrom.value && {createdFrom: createdFrom.value}),
          ...(createdTo.value && {createdTo: createdTo.value}),
        },
      }),
    {
      fallback: 'Не удалось загрузить рецепты',
      channel: 'inline',
      loading: isLoading,
    },
  );

  if (!res.ok) {
    loadError.value = res.message;
    return;
  }

  const {data} = res.data;
  recipes.value = data.items;
  page.value = data.meta.page;
  totalPages.value = data.meta.totalPages;
  totalRecipes.value = data.meta.total;
}

async function loadAuthors() {
  const res = await runAction(
    () => apiClient.get<{items: AdminAuthorOption[]}>('/admin/recipes/authors'),
    {fallback: 'Не удалось загрузить список авторов', channel: 'inline'},
  );

  if (res.ok) authors.value = res.data.data.items;
}

// Пресет даты меняет два поля подряд — без debounce ушло бы два запроса.
let reloadTimer: number | undefined;

watch([statusFilter, authorId, createdFrom, createdTo], () => {
  window.clearTimeout(reloadTimer);
  reloadTimer = window.setTimeout(() => void loadRecipes(1), 250);
});

async function togglePublishStatus(recipe: AdminRecipeItem) {
  const newStatus = !recipe.isPublished;

  const res = await runAction(
    () => apiClient.patch(`/recipes/${recipe.id}`, {isPublished: newStatus}),
    {
      fallback: 'Не удалось обновить статус публикации',
      loading: (busy) => (updatingId.value = busy ? recipe.id : null),
    },
  );
  if (!res.ok) return;

  recipe.isPublished = newStatus;

  // При активном фильтре статуса рецепт больше ему не соответствует.
  if (statusFilter.value !== 'all') await loadRecipes(page.value);
}

async function deleteRecipe(recipe: AdminRecipeItem) {
  const confirmed = await confirm.danger({
    title: 'Удалить рецепт?',
    message: `Рецепт «${recipe.title}» будет удалён без возможности восстановления.`,
  });
  if (!confirmed) return;

  const res = await runAction(() => apiClient.delete(`/recipes/${recipe.id}`), {
    fallback: 'Не удалось удалить рецепт',
    loading: (busy) => (deletingId.value = busy ? recipe.id : null),
  });
  if (!res.ok) return;

  const wasLastOnPage = recipes.value.length === 1 && page.value > 1;
  await loadRecipes(wasLastOnPage ? page.value - 1 : page.value);
  await loadAuthors();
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
  void loadRecipes(1);
  void loadAuthors();
});

onUnmounted(() => window.clearTimeout(reloadTimer));
</script>
