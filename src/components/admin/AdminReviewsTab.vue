<template>
  <section
    class="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
  >
    <!-- Шапка и статистика -->
    <div
      class="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
    >
      <div>
        <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">Модерация отзывов</h2>
        <p class="text-xs tabular-nums text-slate-500 dark:text-slate-400" aria-live="polite">
          {{ countLabel }}
        </p>
      </div>

      <div class="relative w-full sm:w-72">
        <label for="admin-review-search" class="sr-only">Поиск отзывов</label>
        <font-awesome-icon
          :icon="['fas', 'magnifying-glass']"
          class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
          aria-hidden="true"
        />
        <input
          id="admin-review-search"
          v-model="searchQuery"
          type="search"
          autocomplete="off"
          placeholder="Текст, автор или рецепт…"
          class="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-8 text-xs text-slate-900 outline-none transition-colors focus:border-orange-500 focus:bg-white focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 motion-reduce:transition-none [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900 dark:focus-visible:ring-offset-slate-900"
        />
        <button
          v-if="hasQuery"
          type="button"
          class="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:hover:bg-slate-700 dark:hover:text-slate-200"
          aria-label="Очистить поиск"
          @click="clearSearch"
        >
          <font-awesome-icon :icon="['fas', 'xmark']" class="text-[10px]" />
        </button>
      </div>
    </div>

    <!-- Индикатор загрузки -->
    <div v-if="isLoading" class="flex justify-center py-12">
      <font-awesome-icon :icon="['fas', 'spinner']" class="animate-spin text-2xl text-orange-600" />
    </div>

    <!-- Нет отзывов -->
    <div
      v-else-if="reviews.length === 0"
      class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 py-12 text-center dark:border-slate-800"
    >
      <font-awesome-icon
        :icon="['fas', hasFilters ? 'magnifying-glass' : 'comment-slash']"
        class="text-2xl text-slate-300 dark:text-slate-600"
        aria-hidden="true"
      />
      <p class="text-xs text-slate-500 dark:text-slate-400">
        {{
          hasQuery
            ? `По запросу «${searchQuery.trim()}» отзывов не найдено.`
            : hasFilters
              ? 'Под выбранные фильтры отзывов нет.'
              : 'Отзывов пока нет.'
        }}
      </p>
      <button
        v-if="hasFilters"
        type="button"
        class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-orange-800 dark:hover:bg-orange-950/40 dark:hover:text-orange-300 dark:focus-visible:ring-offset-slate-900"
        @click="
          clearSearch();
          resetFilters();
        "
      >
        Сбросить фильтры
      </button>
    </div>

    <AdminReviewFilters
      v-model:min-rating="minRating"
      v-model:max-rating="maxRating"
      v-model:photos="photosFilter"
      v-model:text="textFilter"
      :disabled="isLoading"
      @reset="resetFilters"
    />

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

    <LoadError v-if="loadError" :message="loadError" @retry="loadReviews(page)" />

    <!-- Таблица отзывов -->
    <div v-else class="overflow-x-auto">
      <table class="w-full text-left text-xs">
        <thead class="border-b border-slate-100 text-slate-400 dark:border-slate-800">
          <tr>
            <th class="pb-3 font-semibold">Пользователь</th>
            <th class="pb-3 font-semibold">Рецепт</th>
            <th class="pb-3 font-semibold">Оценка</th>
            <th class="pb-3 font-semibold">Отзыв</th>
            <th class="pb-3 font-semibold">Фото</th>
            <th class="pb-3 font-semibold">Дата</th>
            <th class="pb-3 text-right font-semibold">Действие</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          <tr v-for="review in reviews" :key="review.id" class="group">
            <!-- Автор -->
            <td class="py-3 pr-4">
              <div class="flex items-center gap-2">
                <UserAvatar
                  :src="review.user.profile?.avatarUrl"
                  :name="review.user.profile?.username"
                  size="sm"
                />
                <span class="font-medium text-slate-900 dark:text-slate-100">
                  {{ review.user.profile?.username || 'Аноним' }}
                </span>
              </div>
            </td>

            <!-- Привязанный рецепт -->
            <td class="py-3 pr-4 max-w-[160px] truncate">
              <RouterLink
                v-if="review.recipe"
                :to="{name: RouteName.recipeDetail, params: {slug: review.recipe.slug}}"
                class="font-medium text-orange-600 hover:underline dark:text-orange-400"
                :title="review.recipe.title"
              >
                {{ review.recipe.title }}
              </RouterLink>
              <span v-else class="text-slate-400">ID: {{ review.recipeId }}</span>
            </td>

            <!-- Оценка (звёзды) -->
            <td class="py-3 pr-4 whitespace-nowrap">
              <div class="flex items-center gap-1">
                <font-awesome-icon :icon="['fas', 'star']" class="text-amber-400 text-xs" />
                <span class="font-bold text-slate-800 dark:text-slate-200">{{
                  review.rating
                }}</span>
                <span class="text-[10px] text-slate-400">/ 5</span>
              </div>
            </td>

            <!-- Текст комментария -->
            <td class="py-3 pr-4 max-w-xs">
              <p
                class="line-clamp-2 text-slate-600 dark:text-slate-300"
                :title="review.comment || ''"
              >
                {{ review.comment || '— Без текста —' }}
              </p>
            </td>

            <!-- Прикреплённое фото блюда -->
            <td class="py-3 pr-4">
              <button
                v-if="review.images[0]?.url"
                type="button"
                class="h-9 w-9 overflow-hidden rounded-lg border border-slate-200 focus:outline-none dark:border-slate-700"
                @click="previewImage = review.images[0].url"
              >
                <img :src="review.images[0].url" alt="Фото" class="h-full w-full object-cover" />
              </button>
              <span v-else class="text-slate-300 dark:text-slate-600">—</span>
            </td>

            <!-- Дата -->
            <td class="py-3 pr-4 text-slate-500 whitespace-nowrap dark:text-slate-400">
              {{ formatDate(review.createdAt) }}
            </td>

            <!-- Удаление -->
            <td class="py-3 text-right">
              <button
                type="button"
                :disabled="deletingId === review.id"
                class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                title="Удалить отзыв"
                @click="deleteReview(review.id)"
              >
                <font-awesome-icon
                  :icon="deletingId === review.id ? ['fas', 'spinner'] : ['fas', 'trash']"
                  class="text-xs"
                  :class="{'animate-spin': deletingId === review.id}"
                />
              </button>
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
      :total="totalReviews"
      :limit="PAGE_SIZE"
      :disabled="isLoading"
      @update:page="handlePageChange"
    />

    <!-- Модалка просмотра полноразмерного фото -->
    <Teleport to="body">
      <div
        v-if="previewImage"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        @click="previewImage = null"
      >
        <button
          type="button"
          class="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          @click="previewImage = null"
        >
          <font-awesome-icon :icon="['fas', 'xmark']" class="text-lg" />
        </button>
        <img
          :src="previewImage"
          alt="Увеличенное фото отзыва"
          class="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
          @click.stop
        />
      </div>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import {ref, computed, onMounted, onUnmounted, watch} from 'vue';
import {RouterLink} from 'vue-router';
import apiClient from '@/api/client';
import type {Schema} from '@/types/api';
import {useConfirm} from '@/composables/useConfirm';
import {runAction} from '@/api/error-reporting';
import LoadError from '@/components/common/LoadError.vue';
import UserAvatar from '@/components/common/UserAvatar.vue';
import BasePagination from '@/components/common/BasePagination.vue';
import AdminReviewFilters from '@/components/admin/AdminReviewFilters.vue';
import {scrollToListTop} from '@/utils/scroll-to-anchor';
import {RouteName} from '@/router/route-names';
import {currentTzOffset} from '@/utils/timezone';

const confirm = useConfirm();

type AdminReviewItem = Schema<'AdminReviewListResponseDto'>['items'][number];

const PAGE_SIZE = 15;

const reviews = ref<AdminReviewItem[]>([]);
const isLoading = ref(false);
const deletingId = ref<string | null>(null);
const previewImage = ref<string | null>(null);
const searchQuery = ref('');

type TriState = 'all' | 'with' | 'without';

const minRating = ref<number | null>(null);
const maxRating = ref<number | null>(null);
const photosFilter = ref<TriState>('all');
const textFilter = ref<TriState>('all');

const listAnchor = ref<HTMLElement | null>(null);

const page = ref(1);
const totalPages = ref(1);
const totalReviews = ref(0);

const loadError = ref<string | null>(null);

const hasQuery = computed(() => searchQuery.value.trim().length > 0);

const hasFilters = computed(
  () =>
    hasQuery.value ||
    minRating.value !== null ||
    maxRating.value !== null ||
    photosFilter.value !== 'all' ||
    textFilter.value !== 'all',
);

const countLabel = computed(() =>
  hasFilters.value
    ? `Найдено отзывов: ${totalReviews.value}`
    : `Всего оставлено отзывов: ${totalReviews.value}`,
);

async function loadReviews(targetPage = 1) {
  loadError.value = null;

  const term = searchQuery.value.trim();

  const res = await runAction(
    () =>
      apiClient.get<Schema<'AdminReviewListResponseDto'>>('/admin/reviews', {
        params: {
          page: targetPage,
          limit: PAGE_SIZE,
          tzOffset: currentTzOffset(),
          ...(term && {search: term}),
          ...(minRating.value !== null && {minRating: minRating.value}),
          ...(maxRating.value !== null && {maxRating: maxRating.value}),
          ...(photosFilter.value !== 'all' && {photos: photosFilter.value}),
          ...(textFilter.value !== 'all' && {text: textFilter.value}),
        },
      }),
    {
      fallback: 'Не удалось загрузить отзывы',
      channel: 'inline',
      loading: isLoading,
    },
  );

  if (!res.ok) {
    loadError.value = res.message;
    return;
  }

  const {data} = res.data;
  reviews.value = data.items;
  page.value = data.meta.page;
  totalPages.value = data.meta.totalPages;
  totalReviews.value = data.meta.total;
}

async function handlePageChange(target: number) {
  if (target === page.value) return;
  await loadReviews(target);
  scrollToListTop(listAnchor.value);
}

function clearSearch() {
  searchQuery.value = '';
}

function resetFilters() {
  minRating.value = null;
  maxRating.value = null;
  photosFilter.value = 'all';
  textFilter.value = 'all';
}

// Поиск и фильтры идут по всей таблице: ввод debounce'ится, страница сбрасывается.
let searchTimer: number | undefined;

watch([searchQuery, minRating, maxRating, photosFilter, textFilter], () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => void loadReviews(1), 300);
});

async function deleteReview(reviewId: string) {
  const confirmed = await confirm.danger({
    title: 'Удалить отзыв?',
    message: 'Отзыв будет удалён без возможности восстановления.',
  });
  if (!confirmed) return;

  const res = await runAction(() => apiClient.delete(`/reviews/${reviewId}`), {
    fallback: 'Не удалось удалить отзыв',
    loading: (busy) => (deletingId.value = busy ? reviewId : null),
  });
  if (!res.ok) return;

  const wasLastOnPage = reviews.value.length === 1 && page.value > 1;
  await loadReviews(wasLastOnPage ? page.value - 1 : page.value);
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
  void loadReviews(1);
});

onUnmounted(() => window.clearTimeout(searchTimer));
</script>
