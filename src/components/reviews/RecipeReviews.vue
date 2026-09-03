<script
    setup
    lang="ts"
>
import {ref, onMounted, computed, watch} from 'vue';
import {useRouter, useRoute} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {reviewsApi} from '@/api/reviews.api';
import type {Review} from '@/types/review';
import StarRating from './StarRating.vue';
import ReviewModal from './ReviewModal.vue';

interface Props {
  recipeId: string;
  recipeTitle?: string;
  averageRating?: number;
  ratingsCount?: number;
}

const props = withDefaults(defineProps<Props>(), {
  recipeTitle: '',
  averageRating: 0,
  ratingsCount: 0,
});

const emit = defineEmits<{
  (e: 'review-added', stats?: {
    averageRating: number;
    ratingsCount: number
  }): void;
}>();

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

// Состояние отзывов
const reviews = ref<Review[]>([]);
const isLoading = ref(false);
const page = ref(1);
const totalPages = ref(1);
const totalReviews = ref(0);

// Модальные окна
const isReviewModalOpen = ref(false);
const previewModalImage = ref<string | null>(null);

const isAuthenticated = computed(() => authStore.isAuthenticated);

// Проверка прав на удаление отзыва (Автор, Модератор или Администратор)
function canDeleteReview(authorId: string): boolean {
  if (!authStore.isAuthenticated || !authStore.user) return false;
  const user = authStore.user;
  return user.role === 'ADMIN' || user.role === 'MODERATOR' || user.id === authorId;
}

async function loadReviews(targetPage = 1) {
  if (!props.recipeId) return;

  isLoading.value = true;
  try {
    const res = await reviewsApi.getRecipeReviews(props.recipeId, targetPage, 6);
    reviews.value = res.data;
    page.value = res.meta.page;
    totalPages.value = res.meta.totalPages;
    totalReviews.value = res.meta.total;
  } catch (err) {
    console.error('Ошибка загрузки отзывов:', err);
  } finally {
    isLoading.value = false;
  }
}

watch(
    () => props.recipeId,
    (newId) => {
      if (newId) {
        loadReviews(1);
      }
    },
);

function handleOpenModal() {
  if (!isAuthenticated.value) {
    router.push({name: 'login', query: {redirect: route.fullPath}});
    return;
  }
  isReviewModalOpen.value = true;
}

async function handleReviewCreated(stats?: {
  averageRating: number;
  ratingsCount: number
}) {
  emit('review-added', stats);
  await loadReviews(1);
}

async function handleDeleteReview(reviewId: string) {
  if (!confirm('Вы действительно хотите удалить этот отзыв?')) return;

  try {
    await reviewsApi.deleteReview(reviewId);
    reviews.value = reviews.value.filter((r) => r.id !== reviewId);
    totalReviews.value = Math.max(0, totalReviews.value - 1);
    emit('review-added');
  } catch (err) {
    console.error('Ошибка при удалении отзыва:', err);
  }
}

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStr));
}

onMounted(() => {
  loadReviews(1);
});
</script>

<template>
  <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
    <!-- Шапка блока отзывов со сводкой и кнопкой вызова модального окна -->
    <div class="flex flex-col gap-6 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Отзывы и оценки
        </h2>
        <div class="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>Всего отзывов: <strong class="text-slate-700 dark:text-slate-200">{{
              totalReviews
            }}</strong></span>
          <span>•</span>
          <div class="flex items-center gap-1">
            <font-awesome-icon
                :icon="['fas', 'star']"
                class="text-amber-400"
            />
            <strong class="text-slate-900 dark:text-slate-100">{{
                (averageRating || 0).toFixed(1)
              }}</strong>
            <span>/ 5</span>
          </div>
        </div>
      </div>

      <!-- Кнопка вызова модалки создания отзыва -->
      <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95"
          @click="handleOpenModal"
      >
        <font-awesome-icon :icon="['fas', 'pen-to-square']" />
        <span>Оставить отзыв с фото</span>
      </button>
    </div>

    <!-- Индикатор загрузки -->
    <div
        v-if="isLoading"
        class="flex justify-center py-12"
    >
      <font-awesome-icon
          :icon="['fas', 'spinner']"
          class="animate-spin text-2xl text-emerald-600"
      />
    </div>

    <!-- Список отзывов -->
    <div
        v-else-if="reviews.length > 0"
        class="mt-6 flex flex-col divide-y divide-slate-100 dark:divide-slate-800"
    >
      <article
          v-for="review in reviews"
          :key="review.id"
          class="flex flex-col gap-3 py-6 first:pt-0 last:pb-0"
      >
        <!-- Шапка отзыва: автор, аватар, дата, рейтинг, удаление -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <img
                v-if="review.user.avatarUrl"
                :src="review.user.avatarUrl"
                :alt="review.user.username"
                class="h-9 w-9 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-800"
            />
            <div
                v-else
                class="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              {{ review.user.username.charAt(0).toUpperCase() }}
            </div>

            <div>
              <div class="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {{ review.user.username }}
              </div>
              <time
                  :datetime="review.createdAt"
                  class="text-[11px] text-slate-400 dark:text-slate-500"
              >
                {{ formatDate(review.createdAt) }}
              </time>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <StarRating
                :model-value="review.rating"
                readonly
                size="sm"
            />
            <button
                v-if="canDeleteReview(review.user.id)"
                type="button"
                class="p-1 text-slate-400 transition-colors hover:text-rose-500"
                title="Удалить отзыв"
                aria-label="Удалить отзыв"
                @click="handleDeleteReview(review.id)"
            >
              <font-awesome-icon
                  :icon="['fas', 'trash']"
                  class="text-xs"
              />
            </button>
          </div>
        </div>

        <!-- Текст комментария -->
        <p
            v-if="review.comment"
            class="whitespace-pre-line pl-12 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
        >
          {{ review.comment }}
        </p>

        <!-- Прикрепленное фото приготовленного блюда -->
        <div
            v-if="review.imageUrl"
            class="pl-12 pt-1"
        >
          <button
              type="button"
              class="group relative h-24 w-24 overflow-hidden rounded-xl border border-slate-200 focus:outline-none dark:border-slate-700"
              aria-label="Увеличить фото блюда"
              @click="previewModalImage = review.imageUrl ?? null"
          >
            <img
                :src="review.imageUrl"
                alt="Фото готового блюда"
                class="h-full w-full object-cover transition-transform duration-200 group-hover:scale-110"
            />
            <span class="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
              <font-awesome-icon
                  :icon="['fas', 'magnifying-glass-plus']"
                  class="text-sm text-white"
              />
            </span>
          </button>
        </div>
      </article>

      <!-- Пагинация списка отзывов -->
      <div
          v-if="totalPages > 1"
          class="flex items-center justify-between pt-6"
      >
        <button
            type="button"
            :disabled="page <= 1"
            class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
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
            class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            @click="loadReviews(page + 1)"
        >
          Вперед
        </button>
      </div>
    </div>

    <!-- Заглушка, если отзывов еще нет -->
    <div
        v-else
        class="flex flex-col items-center justify-center py-10 text-center"
    >
      <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
        <font-awesome-icon
            :icon="['fas', 'comment-dots']"
            class="text-xl"
        />
      </div>
      <p class="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
        Отзывов пока нет
      </p>
      <p class="mt-0.5 max-w-xs text-xs text-slate-500 dark:text-slate-400">
        Приготовьте это блюдо и поделитесь впечатлением первым!
      </p>
    </div>

    <!-- Модальное окно написания отзыва -->
    <ReviewModal
        :is-open="isReviewModalOpen"
        :recipe-id="recipeId"
        :recipe-title="recipeTitle"
        @close="isReviewModalOpen = false"
        @review-created="handleReviewCreated"
    />

    <!-- Полноэкранный просмотр прикрепленного фото -->
    <Teleport to="body">
      <div
          v-if="previewModalImage"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          @click="previewModalImage = null"
      >
        <button
            type="button"
            class="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="Закрыть фото"
            @click="previewModalImage = null"
        >
          <font-awesome-icon
              :icon="['fas', 'xmark']"
              class="text-lg"
          />
        </button>
        <img
            :src="previewModalImage"
            alt="Увеличенное фото блюда"
            class="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
            @click.stop
        />
      </div>
    </Teleport>
  </section>
</template>