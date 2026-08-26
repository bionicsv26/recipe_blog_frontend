<script
    setup
    lang="ts"
>
import {ref, onMounted, computed} from 'vue';
import {RouterLink} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {reviewsApi} from '@/api/reviews.api';
import type {Review} from '@/types/review';
import StarRating from './StarRating.vue';

const props = defineProps<{
  recipeId: string;
  averageRating?: number;
  ratingsCount?: number;
}>();

const emit = defineEmits<{
  (e: 'review-added'): void;
}>();

const authStore = useAuthStore();

// Состояние отзывов
const reviews = ref<Review[]>([]);
const isLoading = ref(false);
const isSubmitting = ref(false);
const page = ref(1);
const totalPages = ref(1);
const totalReviews = ref(0);

// Состояние формы нового отзыва
const newRating = ref(5);
const newComment = ref('');
const formError = ref<string | null>(null);
const formSuccess = ref(false);

const isAuthenticated = computed(() => authStore.isAuthenticated);
const currentUserId = computed(() => authStore.user?.id);

async function loadReviews(targetPage = 1) {
  isLoading.value = true;
  try {
    const res = await reviewsApi.getRecipeReviews(props.recipeId, targetPage, 5);
    reviews.value = res.data;
    page.value = res.meta.page;
    totalPages.value = res.meta.totalPages;
    totalReviews.value = res.meta.total;
  } catch (err) {
    console.error('Ошибка загрузки отзывов', err);
  } finally {
    isLoading.value = false;
  }
}

async function handleSubmitReview() {
  if (newRating.value < 1) {
    formError.value = 'Пожалуйста, поставьте оценку от 1 до 5 звезд';
    return;
  }

  isSubmitting.value = true;
  formError.value = null;
  formSuccess.value = false;

  try {
    await reviewsApi.addReview(props.recipeId, {
      rating: newRating.value,
      comment: newComment.value.trim() || undefined,
    });

    newComment.value = '';
    newRating.value = 5;
    formSuccess.value = true;

    emit('review-added');
    await loadReviews(1);
  } catch (err: any) {
    formError.value =
        err.response?.data?.message || 'Не удалось отправить отзыв. Попробуйте позже.';
  } finally {
    isSubmitting.value = false;
  }
}

async function handleDeleteReview(reviewId: string) {
  if (!confirm('Вы уверены, что хотите удалить этот отзыв?')) return;
  try {
    await reviewsApi.deleteReview(reviewId);
    reviews.value = reviews.value.filter((r) => r.id !== reviewId);
    totalReviews.value = Math.max(0, totalReviews.value - 1);
    emit('review-added');
  } catch (err) {
    console.error('Ошибка при удалении отзыва', err);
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
  <section class="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div class="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-6 dark:border-slate-800">
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Отзывы и оценки
        </h2>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Всего отзывов: <span class="font-semibold">{{ totalReviews }}</span>
        </p>
      </div>

      <!-- Сводный рейтинг -->
      <div class="flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-2.5 dark:bg-amber-950/30">
        <font-awesome-icon
            icon="star"
            class="text-2xl text-amber-400"
        />
        <div>
          <div class="text-xl font-extrabold text-slate-900 dark:text-slate-100 leading-none">
            {{ (averageRating || 0).toFixed(1) }}
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400">
            из 5 звезд
          </div>
        </div>
      </div>
    </div>

    <!-- 1. Форма отправки отзыва -->
    <div class="mb-10 rounded-2xl border border-slate-100 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-800/40">
      <div v-if="isAuthenticated">
        <h3 class="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Оставить отзыв
        </h3>

        <form
            @submit.prevent="handleSubmitReview"
            class="flex flex-col gap-4"
        >
          <!-- Выбор оценки звездами -->
          <div class="flex items-center gap-3">
            <span class="text-xs font-medium text-slate-600 dark:text-slate-400">Ваша оценка:</span>
            <StarRating
                v-model="newRating"
                size="lg"
            />
          </div>

          <!-- Текстовое поле -->
          <div>
            <textarea
                v-model="newComment"
                rows="3"
                placeholder="Поделитесь впечатлениями о рецепте (что изменили, как получилось)..."
                class="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
            ></textarea>
          </div>

          <!-- Ошибки / Успех -->
          <p
              v-if="formError"
              class="text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            {{ formError }}
          </p>
          <p
              v-if="formSuccess"
              class="text-xs font-medium text-emerald-600 dark:text-emerald-400"
          >
            Спасибо! Ваш отзыв успешно опубликован.
          </p>

          <div class="flex justify-end">
            <button
                type="submit"
                :disabled="isSubmitting"
                class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 disabled:opacity-50"
            >
              <font-awesome-icon
                  v-if="isSubmitting"
                  icon="spinner"
                  class="animate-spin"
              />
              <span>{{
                  isSubmitting ? 'Отправка...' : 'Опубликовать отзыв'
                }}</span>
            </button>
          </div>
        </form>
      </div>

      <!-- Призыв к авторизации для гостей -->
      <div
          v-else
          class="flex flex-col sm:flex-row items-center justify-between gap-4 py-2 text-center sm:text-left"
      >
        <div>
          <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Хотите оценить блюдо?
          </h3>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            Авторизуйтесь, чтобы оставлять отзывы и ставить оценки.
          </p>
        </div>
        <RouterLink
            to="/auth/login"
            class="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Войти
        </RouterLink>
      </div>
    </div>

    <!-- 2. Список отзывов -->
    <div
        v-if="isLoading"
        class="flex justify-center py-8"
    >
      <font-awesome-icon
          icon="spinner"
          class="animate-spin text-2xl text-emerald-600"
      />
    </div>

    <div
        v-else-if="reviews.length > 0"
        class="flex flex-col divide-y divide-slate-100 dark:divide-slate-800"
    >
      <div
          v-for="review in reviews"
          :key="review.id"
          class="flex flex-col gap-2 py-5 first:pt-0 last:pb-0"
      >
        <div class="flex items-center justify-between">
          <!-- Автор отзыва -->
          <div class="flex items-center gap-3">
            <img
                v-if="review.user.avatarUrl"
                :src="review.user.avatarUrl"
                :alt="review.user.username"
                class="h-8 w-8 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <div
                v-else
                class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300"
            >
              {{ review.user.username.charAt(0).toUpperCase() }}
            </div>

            <div>
              <div class="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-none">
                {{ review.user.username }}
              </div>
              <div class="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                {{ formatDate(review.createdAt) }}
              </div>
            </div>
          </div>

          <!-- Оценка и удаление -->
          <div class="flex items-center gap-3">
            <StarRating
                :model-value="review.rating"
                readonly
                size="sm"
            />
            <button
                v-if="currentUserId === review.user.id"
                type="button"
                class="text-xs text-rose-500 hover:text-rose-700 p-1"
                title="Удалить свой отзыв"
                @click="handleDeleteReview(review.id)"
            >
              <font-awesome-icon icon="trash" />
            </button>
          </div>
        </div>

        <!-- Текст комментария -->
        <p
            v-if="review.comment"
            class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed pl-11"
        >
          {{ review.comment }}
        </p>
      </div>

      <!-- Пагинация отзывов -->
      <div
          v-if="totalPages > 1"
          class="flex justify-between items-center pt-6"
      >
        <button
            type="button"
            :disabled="page <= 1"
            class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
            @click="loadReviews(page - 1)"
        >
          Назад
        </button>
        <span class="text-xs text-slate-500">
          {{ page }} из {{ totalPages }}
        </span>
        <button
            type="button"
            :disabled="page >= totalPages"
            class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
            @click="loadReviews(page + 1)"
        >
          Вперед
        </button>
      </div>
    </div>

    <div
        v-else
        class="py-8 text-center text-sm text-slate-500 dark:text-slate-400"
    >
      Отзывов пока нет. Будьте первым, кто оценит этот рецепт!
    </div>
  </section>
</template>