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
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  folder: 'temp',
  label: 'Загрузить фото',
  error: '',
});

const emit = defineEmits<{
  (e: 'update:modelValue', val: string | null): void;
}>();

const fileInputRef = ref<HTMLInputElement | null>(null);
const isUploading = ref(false);
const uploadError = ref<string | null>(null);

function triggerSelect() {
  fileInputRef.value?.click();
}

async function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  // Проверка размера на клиенте (5 MB)
  if (file.size > 5 * 1024 * 1024) {
    uploadError.value = 'Файл не должен превышать 5 МБ';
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

function removeImage() {
  emit('update:modelValue', null);
}
</script>

<template>
  <div class="image-uploader">
    <input
        ref="fileInputRef"
        type="file"
        accept="image/png, image/jpeg, image/webp, image/avif"
        class="hidden-input"
        @change="handleFileChange"
    />

    <!-- Контейнер с превью -->
    <div
        v-if="modelValue"
        class="preview-container"
    >
      <img
          :src="modelValue"
          alt="Preview"
          class="preview-img"
      />
      <div class="overlay">
        <button
            type="button"
            class="btn-action edit"
            @click="triggerSelect"
        >Изменить
        </button>
        <button
            type="button"
            class="btn-action remove"
            @click="removeImage"
        >Удалить
        </button>
      </div>
    </div>

    <!-- Область загрузки -->
    <div
        v-else
        class="upload-box"
        :class="{ 'has-error': error || uploadError, loading: isUploading }"
        @click="triggerSelect"
    >
      <span v-if="isUploading">Загрузка...</span>
      <template v-else>
        <svg
            class="upload-icon"
            viewBox="0 0 24 24"
            width="28"
            height="28"
            fill="none"
            stroke="currentColor"
        >
          <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 4v16m8-8H4"
          />
        </svg>
        <span class="upload-label">{{ label }}</span>
        <span class="upload-hint">PNG, JPG, WebP до 5 МБ</span>
      </template>
    </div>

    <p
        v-if="error || uploadError"
        class="error-text"
    >{{ error || uploadError }}
    </p>
  </div>
</template>

<style scoped>
.hidden-input {
  display: none;
}

.image-uploader {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.preview-container {
  position: relative;
  width: 100%;
  height: 200px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.preview-container:hover .overlay {
  opacity: 1;
}

.btn-action {
  padding: 6px 14px;
  font-size: 13px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
}

.btn-action.edit {
  background: #ffffff;
  color: #1a202c;
}

.btn-action.remove {
  background: #e53e3e;
  color: #ffffff;
}

.upload-box {
  width: 100%;
  height: 140px;
  border: 2px dashed #cbd5e1;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  background: #f8fafc;
  transition: border-color 0.2s, background 0.2s;
}

.upload-box:hover {
  border-color: #3b82f6;
  background: #eff6ff;
}

.upload-box.has-error {
  border-color: #ef4444;
}

.upload-box.loading {
  pointer-events: none;
  opacity: 0.7;
}

.upload-icon {
  stroke: #64748b;
}

.upload-label {
  font-size: 14px;
  font-weight: 500;
  color: #334155;
}

.upload-hint {
  font-size: 12px;
  color: #94a3b8;
}

.error-text {
  font-size: 12px;
  color: #ef4444;
  margin: 0;
}
</style>