<script
    setup
    lang="ts"
>
import {ref} from 'vue';
import {useImageUpload, type UploadFolder} from '@/composables/useImageUpload';

interface Props {
  modelValue?: string | null;
  folder?: UploadFolder;
  label?: string;
  variant?: 'cover' | 'avatar' | 'compact';
  maxSizeMb?: number;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  folder: 'temp',
  label: '',
  variant: 'cover',
  maxSizeMb: 5,
  disabled: false,
});

const emit = defineEmits<{
  (e: 'update:modelValue', val: string | null): void;
}>();

const {isUploading, uploadError, uploadImageFromEvent} = useImageUpload();
const fileInputRef = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);

function triggerSelect() {
  if (!props.disabled && !isUploading.value) {
    fileInputRef.value?.click();
  }
}

async function handleFileChange(event: Event) {
  const url = await uploadImageFromEvent(event, {
    folder: props.folder,
    maxSizeMb: props.maxSizeMb,
  });
  if (url) {
    emit('update:modelValue', url);
  }
}

function handleDrop(event: DragEvent) {
  isDragging.value = false;
  if (props.disabled || isUploading.value) return;

  const file = event.dataTransfer?.files?.[0];
  if (file && fileInputRef.value) {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    fileInputRef.value.files = dataTransfer.files;
    fileInputRef.value.dispatchEvent(new Event('change'));
  }
}

function removeImage() {
  emit('update:modelValue', null);
}
</script>

<template>
  <div class="flex flex-col gap-1.5 text-left">
    <label
        v-if="label"
        class="text-xs font-bold uppercase text-slate-500 dark:text-slate-400"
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

    <!-- Вариант 1: Аватар (Круглый блок) -->
    <div
        v-if="variant === 'avatar'"
        class="flex items-center gap-4"
    >
      <div
          class="relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-orange-50 transition hover:opacity-90 dark:border-slate-700 dark:bg-slate-800"
          @click="triggerSelect"
      >
        <img
            v-if="modelValue"
            :src="modelValue"
            alt="Аватар"
            class="h-full w-full object-cover"
        />
        <font-awesome-icon
            v-else
            :icon="['fas', 'camera']"
            class="text-xl text-slate-400"
        />

        <div
            v-if="isUploading"
            class="absolute inset-0 flex items-center justify-center bg-black/50 text-white"
        >
          <font-awesome-icon
              :icon="['fas', 'spinner']"
              class="animate-spin text-lg"
          />
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
            type="button"
            :disabled="isUploading || disabled"
            class="rounded-xl bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-50"
            @click="triggerSelect"
        >
          {{ modelValue ? 'Изменить' : 'Загрузить' }}
        </button>
        <button
            v-if="modelValue"
            type="button"
            class="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:hover:bg-slate-800"
            @click="removeImage"
        >
          Удалить
        </button>
      </div>
    </div>

    <!-- Вариант 2: Компактный (Шаги рецепта и отзывы) -->
    <div
        v-else-if="variant === 'compact'"
        class="flex items-center gap-3"
    >
      <div
          v-if="modelValue"
          class="group relative h-16 w-24 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
      >
        <img
            :src="modelValue"
            alt="Превью"
            class="h-full w-full object-cover"
        />
        <button
            type="button"
            class="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
            title="Удалить"
            @click="removeImage"
        >
          <font-awesome-icon
              :icon="['fas', 'xmark']"
              class="text-[10px]"
          />
        </button>
      </div>

      <button
          v-else
          type="button"
          :disabled="isUploading || disabled"
          class="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          @click="triggerSelect"
      >
        <font-awesome-icon
            :icon="isUploading ? ['fas', 'spinner'] : ['fas', 'camera']"
            :class="{ 'animate-spin': isUploading }"
        />
        <span>{{ isUploading ? 'Загрузка...' : 'Прикрепить фото' }}</span>
      </button>
    </div>

    <!-- Вариант 3: Полноразмерная обложка (По умолчанию) -->
    <div v-else>
      <div
          v-if="modelValue"
          class="group relative aspect-[16/9] w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
      >
        <img
            :src="modelValue"
            alt="Обложка рецепта"
            class="h-full w-full object-cover"
        />
        <div class="absolute right-2 top-2 flex items-center gap-1.5">
          <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
              title="Заменить фото"
              @click="triggerSelect"
          >
            <font-awesome-icon
                :icon="['fas', 'arrow-rotate-right']"
                class="text-[10px]"
            />
          </button>
          <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
              title="Удалить фото"
              @click="removeImage"
          >
            <font-awesome-icon
                :icon="['fas', 'trash']"
                class="text-[10px]"
            />
          </button>
        </div>
      </div>

      <div
          v-else
          class="flex max-w-md cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-slate-500 transition-colors"
          :class="[
          isDragging
            ? 'scale-[0.99] border-orange-500 bg-orange-50/20 dark:bg-orange-950/20'
            : 'border-slate-200 hover:border-orange-500 hover:bg-orange-50/20 dark:border-slate-700 dark:text-slate-400',
          disabled || isUploading ? 'cursor-not-allowed opacity-60' : '',
        ]"
          @click="triggerSelect"
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="handleDrop"
      >
        <font-awesome-icon
            :icon="isUploading ? ['fas', 'spinner'] : ['fas', 'cloud-arrow-up']"
            class="text-2xl"
            :class="{ 'animate-spin': isUploading }"
        />
        <span class="text-xs font-medium">
          {{
            isUploading ? 'Загрузка...' : 'Загрузить обложку (JPG, PNG, WEBP)'
          }}
        </span>
        <span class="text-[10px] text-slate-400">до {{ maxSizeMb }} МБ</span>
      </div>
    </div>

    <!-- Текст ошибки валидации/загрузки -->
    <p
        v-if="uploadError"
        class="text-xs text-rose-500"
    >
      {{ uploadError }}
    </p>
  </div>
</template>