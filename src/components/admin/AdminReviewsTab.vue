<template>
  <section
    class="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
  >
    <!-- Шапка и статистика -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 dark:border-slate-800"
    >
      <div>
        <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">
          Модерация отзывов
        </h2>
        <p class="text-xs text-slate-500">
          Всего оставлено отзывов: {{ totalReviews }}
        </p>
      </div>

      <!-- Поиск / Фильтр по автору или комментарию -->
      <div class="w-full sm:w-64">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Фильтр по тексту или автору..."
          class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-orange-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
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

    <!-- Нет отзывов -->
    <div
      v-else-if="filteredReviews.length === 0"
      class="py-12 text-center text-xs text-slate-500"
    >
      Отзывы не найдены.
    </div>

    <!-- Таблица отзывов -->
    <div
      v-else
      class="overflow-x-auto"
    >
      <table class="w-full text-left text-xs">
        <thead class="border-b border-slate-100 text-slate-400 dark:border-slate-800">
          <tr>
            <th class="pb-3 font-semibold">
              Пользователь
            </th>
            <th class="pb-3 font-semibold">
              Рецепт
            </th>
            <th class="pb-3 font-semibold">
              Оценка
            </th>
            <th class="pb-3 font-semibold">
              Отзыв
            </th>
            <th class="pb-3 font-semibold">
              Фото
            </th>
            <th class="pb-3 font-semibold">
              Дата
            </th>
            <th class="pb-3 text-right font-semibold">
              Действие
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
          <tr
            v-for="review in filteredReviews"
            :key="review.id"
            class="group"
          >
            <!-- Автор -->
            <td class="py-3 pr-4">
              <div class="flex items-center gap-2">
                <img
                  v-if="review.user.profile?.avatarUrl"
                  :src="review.user.profile.avatarUrl"
                  :alt="review.user.profile?.username ?? ''"
                  class="h-7 w-7 rounded-full object-cover"
                >
                <div
                  v-else
                  class="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  {{ review.user.profile?.username?.charAt(0).toUpperCase() || 'U' }}
                </div>
                <span class="font-medium text-slate-900 dark:text-slate-100">
                  {{ review.user.profile?.username || 'Аноним' }}
                </span>
              </div>
            </td>

            <!-- Привязанный рецепт -->
            <td class="py-3 pr-4 max-w-[160px] truncate">
              <RouterLink
                v-if="review.recipe"
                :to="`/recipes/${review.recipe.slug}`"
                class="font-medium text-orange-600 hover:underline dark:text-orange-400"
                :title="review.recipe.title"
              >
                {{ review.recipe.title }}
              </RouterLink>
              <span
                v-else
                class="text-slate-400"
              >ID: {{ review.recipeId }}</span>
            </td>

            <!-- Оценка (звёзды) -->
            <td class="py-3 pr-4 whitespace-nowrap">
              <div class="flex items-center gap-1">
                <font-awesome-icon
                  :icon="['fas', 'star']"
                  class="text-amber-400 text-xs"
                />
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
                <img
                  :src="review.images[0].url"
                  alt="Фото"
                  class="h-full w-full object-cover"
                >
              </button>
              <span
                v-else
                class="text-slate-300 dark:text-slate-600"
              >—</span>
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
                  :class="{ 'animate-spin': deletingId === review.id }"
                />
              </button>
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
        @click="loadReviews(page - 1)"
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
        @click="loadReviews(page + 1)"
      >
        Вперед
      </button>
    </div>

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
          <font-awesome-icon
            :icon="['fas', 'xmark']"
            class="text-lg"
          />
        </button>
        <img
          :src="previewImage"
          alt="Увеличенное фото отзыва"
          class="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
          @click.stop
        >
      </div>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import apiClient from '@/api/client';
import type { Schema } from '@/types/api';

type AdminReviewItem = Schema<'AdminReviewListResponseDto'>['items'][number];

const reviews = ref<AdminReviewItem[]>([]);
const isLoading = ref(false);
const deletingId = ref<string | null>(null);
const previewImage = ref<string | null>(null);
const searchQuery = ref('');

const page = ref(1);
const totalPages = ref(1);
const totalReviews = ref(0);

const filteredReviews = computed(() => {
  if (!searchQuery.value.trim()) return reviews.value;
  const q = searchQuery.value.toLowerCase();
  return reviews.value.filter(
    (r) =>
      (r.user.profile?.username ?? '').toLowerCase().includes(q) ||
      (r.comment && r.comment.toLowerCase().includes(q)) ||
      (r.recipe && r.recipe.title.toLowerCase().includes(q)),
  );
});

async function loadReviews(targetPage = 1) {
  isLoading.value = true;
  try {
    const res = await apiClient.get<Schema<'AdminReviewListResponseDto'>>('/admin/reviews', {
      params: {
        page: targetPage,
        limit: 15,
      },
    });

    reviews.value = res.data.items;
    page.value = res.data.meta.page;
    totalPages.value = res.data.meta.totalPages;
    totalReviews.value = res.data.meta.total;
  } catch (err) {
    console.error('Ошибка загрузки отзывов:', err);
  } finally {
    isLoading.value = false;
  }
}

async function deleteReview(reviewId: string) {
  if (!window.confirm('Удалить этот отзыв без возможности восстановления?')) return;

  deletingId.value = reviewId;
  try {
    await apiClient.delete(`/reviews/${reviewId}`);
    reviews.value = reviews.value.filter((r) => r.id !== reviewId);
    totalReviews.value = Math.max(0, totalReviews.value - 1);
  } catch (err: any) {
    alert(err.response?.data?.message || 'Не удалось удалить отзыв');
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
  loadReviews(1);
});
</script>