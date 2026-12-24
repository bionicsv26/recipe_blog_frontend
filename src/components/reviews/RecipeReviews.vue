<script setup lang="ts">
import {ref, onMounted} from 'vue';
import {reviewsApi} from '@/api/reviews.api';
import type {Review} from '@/types/review';
import ReviewModal from './ReviewModal.vue';
import {runAction} from '@/api/error-reporting.ts';
import LoadError from '@/components/common/LoadError.vue';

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
  (
    e: 'review-added',
    stats?: {
      averageRating: number;
      ratingsCount: number;
    },
  ): void;
  (e: 'reviewCreated'): void;
}>();

const reviews = ref<Review[]>([]);
const isLoading = ref(false);
const isModalOpen = ref(false);
const loadError = ref<string | null>(null);

async function loadReviews() {
  loadError.value = null;

  const res = await runAction(() => reviewsApi.getRecipeReviews(props.recipeId), {
    fallback: 'Не удалось загрузить отзывы',
    channel: 'inline',
    loading: isLoading,
  });

  if (!res.ok) {
    loadError.value = res.message;
    reviews.value = [];
    return;
  }

  reviews.value = res.data.items;
}

function handleReviewCreated() {
  isModalOpen.value = false;
  void loadReviews();
  emit('review-added');
  emit('reviewCreated');
}

onMounted(() => {
  void loadReviews();
});
</script>

<template>
  <section
    class="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
  >
    <div
      class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800"
    >
      <div>
        <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">
          Отзывы ({{ ratingsCount || reviews?.length || 0 }})
        </h2>
        <div class="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span class="flex items-center gap-1 font-semibold text-amber-500">
            <font-awesome-icon icon="star" />
            {{ Number(averageRating || 0).toFixed(1) }}
          </span>
          <span>•</span>
          <span>Средняя оценка блюда</span>
        </div>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
        @click="isModalOpen = true"
      >
        <font-awesome-icon icon="comment-medical" />
        <span>Оставить отзыв</span>
      </button>
    </div>

    <LoadError v-if="loadError" :message="loadError" @retry="loadReviews()" />

    <!-- Список отзывов -->
    <div v-if="isLoading" class="space-y-4 animate-pulse">
      <div v-for="i in 2" :key="i" class="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
    </div>

    <div v-else-if="reviews && reviews.length > 0" class="flex flex-col gap-4">
      <div
        v-for="review in reviews"
        :key="review.id"
        class="flex flex-col gap-2 rounded-2xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30"
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <img
              v-if="review.user.profile?.avatarUrl"
              :src="review.user.profile.avatarUrl"
              :alt="review.user.profile?.username || 'Пользователь'"
              class="h-8 w-8 rounded-full object-cover"
            />
            <div
              v-else
              class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200"
            >
              {{ review.user.profile?.username?.charAt(0).toUpperCase() || 'U' }}
            </div>
            <div>
              <div class="text-xs font-bold text-slate-900 dark:text-slate-100">
                {{ review.user.profile?.username || 'Аноним' }}
              </div>
              <div class="text-[10px] text-slate-400">
                {{ new Date(review.createdAt).toLocaleDateString('ru-RU') }}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1 text-xs">
            <font-awesome-icon
              v-for="star in 5"
              :key="star"
              icon="star"
              :class="
                star <= review.rating ? 'text-amber-400' : 'text-slate-200 dark:text-slate-700'
              "
            />
          </div>
        </div>

        <p v-if="review.comment" class="text-sm text-slate-600 dark:text-slate-300">
          {{ review.comment }}
        </p>
      </div>
    </div>

    <div v-else class="py-8 text-center text-sm text-slate-400 dark:text-slate-500">
      Пока нет ни одного отзыва. Станьте первым, кто поделится впечатлением!
    </div>

    <!-- Модальное окно добавления отзыва -->
    <ReviewModal
      :is-open="isModalOpen"
      :recipe-id="recipeId"
      :recipe-title="recipeTitle"
      @close="isModalOpen = false"
      @created="handleReviewCreated"
    />
  </section>
</template>
