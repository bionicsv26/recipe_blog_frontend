<script
    setup
    lang="ts"
>
import {onBeforeUnmount, ref, watch} from 'vue';

interface Props {
  label?: string;
  maxSizeBytes?: number; // По умолчанию 5MB
  accept?: string[];
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  label: '',
  maxSizeBytes: 5 * 1024 * 1024,
  accept: () => ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  disabled: false,
});

const model = defineModel<File | null>({default: null});
const fileInput = ref<HTMLInputElement | null>(null);
const previewUrl = ref<string | null>(null);
const errorMessage = ref<string | null>(null);
const isDragging = ref<boolean>(false);

const cleanupPreview = () => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
};

const validateAndSetFile = (file: File) => {
  errorMessage.value = null;

  if (props.accept.length > 0 && !props.accept.includes(file.type)) {
    errorMessage.value = `Недопустимый формат файла (${file.type}). Разрешены: JPG, PNG, WEBP, AVIF`;
    return;
  }

  if (file.size > props.maxSizeBytes) {
    const maxSizeMb = (props.maxSizeBytes / (1024 * 1024)).toFixed(0);
    errorMessage.value = `Размер файла превышает лимит ${maxSizeMb} МБ`;
    return;
  }

  cleanupPreview();
  previewUrl.value = URL.createObjectURL(file);
  model.value = file;
};

const handleFileInputChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) {
    validateAndSetFile(file);
  }
};

const handleDrop = (event: DragEvent) => {
  isDragging.value = false;
  if (props.disabled) return;

  const file = event.dataTransfer?.files?.[0];
  if (file) {
    validateAndSetFile(file);
  }
};

const handleDragOver = (event: DragEvent) => {
  if (props.disabled) return;
  event.preventDefault();
  isDragging.value = true;
};

const handleDragLeave = () => {
  isDragging.value = false;
};

const removeFile = () => {
  cleanupPreview();
  model.value = null;
  errorMessage.value = null;
  if (fileInput.value) {
    fileInput.value.value = '';
  }
};

const openFileDialog = () => {
  if (!props.disabled && fileInput.value) {
    fileInput.value.click();
  }
};

watch(
    () => model.value,
    (newVal) => {
      if (!newVal && previewUrl.value) {
        cleanupPreview();
      }
    },
);

onBeforeUnmount(() => {
  cleanupPreview();
});
</script>

<template>
  <div class="w-full flex flex-col gap-1.5 text-left">
    <label
        v-if="label"
        class="text-xs font-semibold text-slate-700 dark:text-slate-300"
    >
      {{ label }}
    </label>

    <!-- Скрытый нативный input -->
    <input
        ref="fileInput"
        type="file"
        class="hidden"
        :accept="accept.join(',')"
        :disabled="disabled"
        @change="handleFileInputChange"
    />

    <!-- Блок превью выбранного локального файла -->
    <div
        v-if="previewUrl"
        class="group relative h-56 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
    >
      <img
          :src="previewUrl"
          alt="Превью"
          class="h-full w-full object-cover"
      />
      <div
          class="absolute inset-0 flex items-center justify-center gap-3 bg-black/45 opacity-0 transition-opacity group-hover:opacity-100"
      >
        <button
            type="button"
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-700 shadow-md transition-colors hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title="Заменить изображение"
            @click="openFileDialog"
        >
          <font-awesome-icon :icon="['fas', 'arrow-rotate-right']" />
        </button>
        <button
            type="button"
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white shadow-md transition-colors hover:bg-rose-700"
            title="Удалить"
            @click="removeFile"
        >
          <font-awesome-icon :icon="['fas', 'trash']" />
        </button>
      </div>
    </div>

    <!-- Drag & Drop зона -->
    <div
        v-else
        class="relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 transition-all duration-150"
        :class="[
        isDragging
          ? 'scale-[0.99] border-orange-500 bg-orange-50/50 dark:bg-orange-950/20'
          : 'border-slate-300 bg-slate-50/50 hover:border-orange-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:bg-slate-800',
        disabled ? 'cursor-not-allowed opacity-50' : '',
        errorMessage ? 'border-rose-300 bg-rose-50/30 dark:border-rose-900 dark:bg-rose-950/20' : '',
      ]"
        @click="openFileDialog"
        @dragover.prevent="handleDragOver"
        @dragleave.prevent="handleDragLeave"
        @drop.prevent="handleDrop"
    >
      <div
          class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-xl text-orange-600 dark:bg-orange-950/50 dark:text-orange-400"
      >
        <font-awesome-icon :icon="['fas', 'cloud-arrow-up']" />
      </div>

      <p class="mb-1 text-center text-sm font-medium text-slate-700 dark:text-slate-200">
        <span class="font-semibold text-orange-600 dark:text-orange-400">Нажмите для загрузки</span>
        или перетащите файл
      </p>
      <p class="text-center text-xs text-slate-400 dark:text-slate-500">
        PNG, JPG, WEBP или AVIF (до {{
          (maxSizeBytes / (1024 * 1024)).toFixed(0)
        }} МБ)
      </p>
    </div>

    <!-- Сообщение об ошибке валидации -->
    <p
        v-if="errorMessage"
        class="mt-1 text-xs text-rose-600 dark:text-rose-400"
    >
      {{ errorMessage }}
    </p>
  </div>
</template>