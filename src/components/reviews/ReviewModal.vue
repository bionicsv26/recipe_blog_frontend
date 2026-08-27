<script
    setup
    lang="ts"
>
import {ref, reactive, watch, onMounted, onUnmounted} from 'vue';
import apiClient from '@/api/client';
import {useImageUpload} from '@/composables/useImageUpload';

interface Props {
  isOpen: boolean;
  recipeId: string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submitted'): void;
}>();

const {isUploading, uploadError, uploadImageFromEvent} = useImageUpload();

const form = reactive({
  rating: 5,
  comment: '',
  imageUrl: '' as string,
});

const hoveredRating = ref<number | null>(null);
const isSubmitting = ref(false);
const errorMessage = ref<string | null>(null);

// Сброс формы при открытии модалки
watch(
    () => props.isOpen,
    (val) => {
      if (val) {
        form.rating = 5;
        form.comment = '';
        form.imageUrl = '';
        errorMessage.value = null;
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    },
);

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.isOpen) {
    emit('close');
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown));
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
});

// Загрузка фото к отзыву через composable
async function handlePhotoUpload(event: Event) {
  const url = await uploadImageFromEvent(event, {
    folder: 'reviews',
    maxSizeMb: 5
  });
  if (url) {
    form.imageUrl = url;
  }
}

function removeAttachedPhoto() {
  form.imageUrl = '';
}

// Отправка отзыва
async function handleSubmit() {
  if (!form.comment.trim()) {
    errorMessage.value = 'Пожалуйста, напишите ваш отзыв о рецепте';
    return;
  }

  errorMessage.value = null;
  isSubmitting.value = true;

  try {
    await apiClient.post(`/recipes/${props.recipeId}/reviews`, {
      rating: form.rating,
      comment: form.comment.trim(),
      imageUrl: form.imageUrl || undefined,
    });

    emit('submitted');
    emit('close');
  } catch (err: any) {
    const msg = err.response?.data?.message || 'Не удалось отправить отзыв';
    errorMessage.value = Array.isArray(msg) ? msg[0] : msg;
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <div
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <!-- Затемнение фона -->
      <div
          class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
          @click="emit('close')"
      ></div>

      <!-- Модальное окно -->
      <div
          class="relative flex w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <!-- Шапка модального окна -->
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-slate-100">
              Оставить отзыв
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Поделитесь впечатлением и фотографией блюда
            </p>
          </div>

          <button
              type="button"
              class="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              @click="emit('close')"
          >
            <font-awesome-icon
                :icon="['fas', 'xmark']"
                class="text-base"
            />
          </button>
        </div>

        <!-- Тело формы -->
        <form
            @submit.prevent="handleSubmit"
            class="flex flex-col gap-5 p-6"
        >

          <!-- Сообщение об ошибке -->
          <div
              v-if="errorMessage || uploadError"
              class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            <font-awesome-icon
                :icon="['fas', 'triangle-exclamation']"
                class="mr-1.5"
            />
            {{ errorMessage || uploadError }}
          </div>

          <!-- Выбор оценки звёздами -->
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-bold uppercase text-slate-500">Оценка
              блюда
            </label>
            <div class="flex items-center gap-1.5">
              <button
                  v-for="star in 5"
                  :key="star"
                  type="button"
                  class="p-1 text-xl transition-transform hover:scale-110 focus:outline-none"
                  :class="(hoveredRating || form.rating) >= star ? 'text-amber-400' : 'text-slate-200 dark:text-slate-700'"
                  @mouseenter="hoveredRating = star"
                  @mouseleave="hoveredRating = null"
                  @click="form.rating = star"
              >
                <font-awesome-icon :icon="['fas', 'star']" />
              </button>
              <span class="ml-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {{ form.rating }} из 5
              </span>
            </div>
          </div>

          <!-- Поле комментария -->
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-bold uppercase text-slate-500">Ваш отзыв
              *
            </label>
            <textarea
                v-model="form.comment"
                rows="4"
                required
                placeholder="Получилось ли приготовить? Что изменили в рецепте?..."
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            ></textarea>
          </div>

          <!-- Прикрепление фотографии результата -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-bold uppercase text-slate-500">Фото
              готового блюда
            </label>

            <div
                v-if="form.imageUrl"
                class="relative h-28 w-36 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
            >
              <img
                  :src="form.imageUrl"
                  alt="Фото результата"
                  class="h-full w-full object-cover"
              />
              <button
                  type="button"
                  class="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                  @click="removeAttachedPhoto"
              >
                <font-awesome-icon
                    :icon="['fas', 'trash']"
                    class="text-[10px]"
                />
              </button>
            </div>

            <label
                v-else
                class="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 p-4 text-xs font-medium text-slate-500 transition hover:border-orange-500 hover:bg-orange-50/20 dark:border-slate-700 dark:text-slate-400"
            >
              <font-awesome-icon
                  :icon="isUploading ? ['fas', 'spinner'] : ['fas', 'camera']"
                  :class="{ 'animate-spin': isUploading }"
              />
              <span>{{
                  isUploading ? 'Загрузка...' : 'Прикрепить фото результата (до 5 МБ)'
                }}</span>
              <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  :disabled="isUploading"
                  @change="handlePhotoUpload"
              />
            </label>
          </div>

          <!-- Кнопки действий -->
          <div class="mt-2 flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
                type="button"
                class="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                @click="emit('close')"
            >
              Отмена
            </button>

            <button
                type="submit"
                :disabled="isSubmitting || isUploading"
                class="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-50"
            >
              <font-awesome-icon
                  v-if="isSubmitting"
                  :icon="['fas', 'spinner']"
                  class="animate-spin"
              />
              <span>Отправить отзыв</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  </Teleport>
</template>