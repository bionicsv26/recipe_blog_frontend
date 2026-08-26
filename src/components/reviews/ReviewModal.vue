<script
    setup
    lang="ts"
>
import {ref, watch, onMounted, onUnmounted} from 'vue';
import apiClient from '@/api/client';
import {reviewsApi} from '@/api/reviews.api';
import StarRating from './StarRating.vue';

interface Props {
  isOpen: boolean;
  recipeId: string;
  recipeTitle?: string;
}

const props = withDefaults(defineProps<Props>(), {
  recipeTitle: 'рецепту',
});

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'review-created'): void;
}>();

const rating = ref(5);
const comment = ref('');
const isSubmitting = ref(false);
const isUploadingImage = ref(false);
const errorMessage = ref<string | null>(null);

// Состояние загрузки изображения
const selectedFile = ref<File | null>(null);
const previewUrl = ref<string | null>(null);
const uploadedImageUrl = ref<string | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  // Валидация формата (только JPG, PNG, WEBP)
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    errorMessage.value = 'Поддерживаются только форматы JPEG, PNG и WEBP';
    return;
  }

  // Валидация размера (макс 5MB)
  if (file.size > 5 * 1024 * 1024) {
    errorMessage.value = 'Размер фото не должен превышать 5 МБ';
    return;
  }

  errorMessage.value = null;
  selectedFile.value = file;
  previewUrl.value = URL.createObjectURL(file);
}

function removeImage() {
  selectedFile.value = null;
  uploadedImageUrl.value = null;
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
}

async function uploadImageToMinio(): Promise<string | null> {
  if (!selectedFile.value) return null;

  const formData = new FormData();
  formData.append('file', selectedFile.value);

  isUploadingImage.value = true;
  try {
    const res = await apiClient.post<{
      url: string
    }>('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.url;
  } finally {
    isUploadingImage.value = false;
  }
}

async function handleSubmit() {
  if (rating.value < 1) {
    errorMessage.value = 'Пожалуйста, укажите оценку от 1 до 5 звезд';
    return;
  }

  isSubmitting.value = true;
  errorMessage.value = null;

  try {
    let imageUrl: string | undefined = undefined;

    if (selectedFile.value) {
      const uploaded = await uploadImageToMinio();
      if (uploaded) imageUrl = uploaded;
    }

    await reviewsApi.addReview(props.recipeId, {
      rating: rating.value,
      comment: comment.value.trim() || undefined,
      ...(imageUrl ? {imageUrl} : {}),
    });

    // Очистка и закрытие
    resetForm();
    emit('review-created');
    emit('close');
  } catch (err: any) {
    errorMessage.value =
        err.response?.data?.message || 'Не удалось сохранить отзыв. Попробуйте снова.';
  } finally {
    isSubmitting.value = false;
  }
}

function resetForm() {
  rating.value = 5;
  comment.value = '';
  errorMessage.value = null;
  removeImage();
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.isOpen) {
    emit('close');
  }
}

// Блокировка прокрутки фона при открытом модальном окне
watch(
    () => props.isOpen,
    (val) => {
      if (val) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
        resetForm();
      }
    },
);

onMounted(() => window.addEventListener('keydown', handleKeydown));
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
});
</script>

<template>
  <Teleport to="body">
    <div
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <!-- Затемнение фона (Backdrop) -->
      <div
          class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
          @click="emit('close')"
      ></div>

      <!-- Контейнер модального окна -->
      <div
          class="relative w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl transition-all sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      >
        <!-- Кнопка закрытия -->
        <button
            type="button"
            class="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Закрыть окно"
            @click="emit('close')"
        >
          <font-awesome-icon
              icon="xmark"
              class="text-base"
          />
        </button>

        <!-- Заголовок -->
        <div class="mb-6">
          <h3 class="text-xl font-bold text-slate-900 dark:text-slate-100">
            Оставить отзыв
          </h3>
          <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Поделитесь впечатлением и фото готового блюда
          </p>
        </div>

        <form
            @submit.prevent="handleSubmit"
            class="flex flex-col gap-5"
        >
          <!-- 1. Выбор рейтинга -->
          <div class="flex flex-col items-center gap-2 rounded-2xl bg-slate-50 py-3 dark:bg-slate-800/50">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Ваша оценка блюда
            </span>
            <StarRating
                v-model="rating"
                size="lg"
            />
          </div>

          <!-- 2. Поле комментария -->
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Комментарий
            </label>
            <textarea
                v-model="comment"
                rows="3"
                placeholder="Что понравилось? Были ли сложности в приготовлении?"
                class="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
            ></textarea>
          </div>

          <!-- 3. Загрузка фото блюда в MinIO -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Фото вашего блюда (опционально)
            </label>

            <!-- Скрытый файловый инпут -->
            <input
                ref="fileInputRef"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="hidden"
                @change="handleFileChange"
            />

            <!-- Превью выбранного фото -->
            <div
                v-if="previewUrl"
                class="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
            >
              <img
                  :src="previewUrl"
                  alt="Превью фото блюда"
                  class="h-full w-full object-cover"
              />
              <button
                  type="button"
                  class="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
                  aria-label="Удалить прикрепленное фото"
                  @click="removeImage"
              >
                <font-awesome-icon
                    icon="trash"
                    class="text-xs"
                />
              </button>
            </div>

            <!-- Зона загрузки / клика -->
            <button
                v-else
                type="button"
                class="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 p-4 text-slate-500 transition-colors hover:border-emerald-500 hover:bg-emerald-50/20 hover:text-emerald-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-emerald-500"
                @click="fileInputRef?.click()"
            >
              <font-awesome-icon
                  icon="cloud-arrow-up"
                  class="text-2xl"
              />
              <span class="text-xs font-medium">
                Нажмите, чтобы прикрепить фото готового блюда
              </span>
              <span class="text-[10px] text-slate-400">
                PNG, JPG или WEBP до 5 МБ
              </span>
            </button>
          </div>

          <!-- Вывод ошибки -->
          <p
              v-if="errorMessage"
              class="text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            {{ errorMessage }}
          </p>

          <!-- Кнопки действий -->
          <div class="mt-2 flex items-center justify-end gap-3">
            <button
                type="button"
                class="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                @click="emit('close')"
            >
              Отмена
            </button>

            <button
                type="submit"
                :disabled="isSubmitting || isUploadingImage"
                class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <font-awesome-icon
                  v-if="isSubmitting || isUploadingImage"
                  icon="spinner"
                  class="animate-spin"
              />
              <span>{{
                  isSubmitting || isUploadingImage ? 'Сохранение...' : 'Опубликовать'
                }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>