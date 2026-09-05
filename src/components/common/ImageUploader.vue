<script
    setup
    lang="ts"
>
import {ref} from 'vue';
import apiClient from '@/api/client';

interface Props {
  modelValue?: string | null;
  folder?: 'temp' | 'recipes' | 'avatars';
  label?: string;
  error?: string;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  folder: 'temp',
  label: 'Загрузить фото',
  error: '',
  disabled: false,
});

const emit = defineEmits<{
  (e: 'update:modelValue', val: string | null): void;
}>();

const fileInputRef = ref<HTMLInputElement | null>(null);
const isUploading = ref(false);
const uploadError = ref<string | null>(null);
const isDragging = ref(false);

function triggerSelect() {
  if (!props.disabled && !isUploading.value) {
    fileInputRef.value?.click();
  }
}

async function uploadFile(file: File) {
  // Проверка размера на клиенте (5 MB)
  if (file.size > 5 * 1024 * 1024) {
    uploadError.value = 'Файл не должен превышать 5 МБ';
    return;
  }

  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];
  if (!allowedTypes.includes(file.type)) {
    uploadError.value = 'Разрешены только форматы JPG, PNG, WEBP, AVIF';
    return;
  }

  const formData = new FormData();
  formData.append('file', file);

  isUploading.value = true;
  uploadError.value = null;

  try {
    const response = await apiClient.post<{ url: string }>(
        `/uploads/image?folder=${props.folder}`,
        formData,
        {headers: {'Content-Type': 'multipart/form-data'}},
    );
    emit('update:modelValue', response.data.url);
  } catch (err: any) {
    uploadError.value = err.response?.data?.message || 'Ошибка загрузки изображения';
  } finally {
    isUploading.value = false;
    if (fileInputRef.value) fileInputRef.value.value = '';
  }
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) {
    uploadFile(file);
  }
}

function handleDrop(event: DragEvent) {
  isDragging.value = false;
  if (props.disabled || isUploading.value) return;

  const file = event.dataTransfer?.files?.[0];
  if (file) {
    uploadFile(file);
  }
}

function handleDragOver(event: DragEvent) {
  if (props.disabled || isUploading.value) return;
  event.preventDefault();
  isDragging.value = true;
}

function removeImage() {
  uploadError.value = null;
  emit('update:modelValue', null);
}
</script>

<template>
  <div class="flex flex-col gap-1.5 text-left">
    <label
        v-if="label"
        class="text-xs font-semibold text-slate-700 dark:text-slate-300"
    >
      {{ label }}
    </label>

    <input
        ref="fileInputRef"
        type="file"
        accept="image/png, image/jpeg, image/webp, image/avif"
        class="hidden"
        :disabled="disabled || isUploading"
        @change="handleFileChange"
    />

    <!-- Контейнер с превью уже загруженной картинки -->
    <div
        v-if="modelValue"
        class="group relative h-48 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
    >
      <img
          :src="modelValue"
          alt="Превью"
          class="h-full w-full object-cover"
      />
      <div
          class="absolute inset-0 flex items-center justify-center gap-3 bg-black/45 opacity-0 transition-opacity group-hover:opacity-100"
      >
        <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-md transition-colors hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title="Заменить фото"
            @click="triggerSelect"
        >
          <font-awesome-icon
              :icon="['fas', 'arrow-rotate-right']"
              class="text-xs"
          />
        </button>
        <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white shadow-md transition-colors hover:bg-rose-700"
            title="Удалить фото"
            @click="removeImage"
        >
          <font-awesome-icon
              :icon="['fas', 'trash']"
              class="text-xs"
          />
        </button>
      </div>
    </div>

    <!-- Область загрузки (Drag & Drop + клик) -->
    <div
        v-else
        class="relative flex h-36 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 transition-all"
        :class="[
        isDragging
          ? 'scale-[0.99] border-orange-500 bg-orange-50/50 dark:bg-orange-950/20'
          : 'border-slate-300 bg-slate-50/50 hover:border-orange-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:bg-slate-800',
        disabled || isUploading ? 'cursor-not-allowed opacity-60' : '',
        error || uploadError ? 'border-rose-300 bg-rose-50/30 dark:border-rose-900 dark:bg-rose-950/20' : '',
      ]"
        @click="triggerSelect"
        @dragover.prevent="handleDragOver"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="handleDrop"
    >
      <!-- Состояние спиннера при активной загрузке на сервер -->
      <div
          v-if="isUploading"
          class="flex flex-col items-center gap-2"
      >
        <font-awesome-icon
            :icon="['fas', 'spinner']"
            class="animate-spin text-2xl text-orange-600"
        />
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">Загрузка на сервер...</span>
      </div>

      <!-- Иконка и текстовая подсказка -->
      <template v-else>
        <div
            class="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-base text-orange-600 dark:bg-orange-950/50 dark:text-orange-400"
        >
          <font-awesome-icon :icon="['fas', 'cloud-arrow-up']" />
        </div>
        <span class="text-xs font-semibold text-slate-700 dark:text-slate-200">
          <span class="text-orange-600 dark:text-orange-400">Выберите файл</span> или перетащите
        </span>
        <span class="mt-0.5 text-[11px] text-slate-400">PNG, JPG, WebP до 5 МБ</span>
      </template>
    </div>

    <!-- Текст ошибки -->
    <p
        v-if="error || uploadError"
        class="text-xs text-rose-500"
    >
      {{ error || uploadError }}
    </p>
  </div>
</template>