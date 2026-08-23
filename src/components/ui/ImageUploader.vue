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
        class="text-sm font-medium text-gray-700"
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

    <!-- Блок превью загруженного изображения -->
    <div
        v-if="previewUrl"
        class="relative group rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 h-56 flex items-center justify-center"
    >
      <img
          :src="previewUrl"
          alt="Превью"
          class="w-full h-full object-cover"
      />
      <div
          class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3"
      >
        <button
            type="button"
            class="p-2.5 bg-white text-gray-700 rounded-xl hover:bg-gray-100 transition shadow-md"
            title="Заменить изображение"
            @click="openFileDialog"
        >
          <font-awesome-icon :icon="['fas', 'arrow-rotate-right']" />
        </button>
        <button
            type="button"
            class="p-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 transition shadow-md"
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
        class="relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 transition-all duration-150 cursor-pointer"
        :class="[
        isDragging
          ? 'border-orange-500 bg-orange-50/50 scale-[0.99]'
          : 'border-gray-300 hover:border-orange-400 bg-gray-50/50 hover:bg-gray-50',
        disabled ? 'opacity-50 cursor-not-allowed' : '',
        errorMessage ? 'border-red-300 bg-red-50/30' : ''
      ]"
        @click="openFileDialog"
        @dragover.prevent="handleDragOver"
        @dragleave.prevent="handleDragLeave"
        @drop.prevent="handleDrop"
    >
      <div class="w-12 h-12 mb-3 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xl">
        <font-awesome-icon :icon="['fas', 'cloud-arrow-up']" />
      </div>

      <p class="text-sm font-medium text-gray-700 text-center mb-1">
        <span class="text-orange-600 font-semibold">Нажмите для загрузки</span>
        или перетащите файл
      </p>
      <p class="text-xs text-gray-400 text-center">
        PNG, JPG, WEBP или AVIF (до {{
          (maxSizeBytes / (1024 * 1024)).toFixed(0)
        }} МБ)
      </p>
    </div>

    <!-- Сообщение об ошибке валидации -->
    <p
        v-if="errorMessage"
        class="text-xs text-red-600 mt-1"
    >
      {{ errorMessage }}
    </p>
  </div>
</template>