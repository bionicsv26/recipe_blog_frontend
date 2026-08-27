<script
    setup
    lang="ts"
>
import {ref, reactive, onMounted} from 'vue';
import {useAuthStore} from '@/stores/auth.store';
import {useImageUpload} from '@/composables/useImageUpload';
import apiClient from '@/api/client';

const authStore = useAuthStore();
const {
  isUploading: isAvatarUploading,
  uploadError: avatarError,
  uploadImageFromEvent
} = useImageUpload();

const isSavingProfile = ref(false);
const isChangingPassword = ref(false);
const profileSuccessMessage = ref<string | null>(null);
const profileErrorMessage = ref<string | null>(null);
const passwordSuccessMessage = ref<string | null>(null);
const passwordErrorMessage = ref<string | null>(null);

// Форма профиля
const profileForm = reactive({
  username: '',
  bio: '',
});

// Форма смены пароля
const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
});

onMounted(() => {
  if (authStore.user) {
    profileForm.username = authStore.user.profile?.username || '';
    profileForm.bio = authStore.user.profile?.bio || '';
  }
});

// Загрузка и обновление аватара через composable
async function handleAvatarUpload(event: Event) {
  profileErrorMessage.value = null;
  profileSuccessMessage.value = null;

  const url = await uploadImageFromEvent(event, {
    folder: 'avatars',
    maxSizeMb: 2
  });
  if (!url) return;

  try {
    const res = await apiClient.patch('/users/profile', {avatarUrl: url});
    if (authStore.user) {
      if (!authStore.user.profile) {
        authStore.user.profile = res.data;
      } else {
        authStore.user.profile.avatarUrl = url;
      }
    }
    profileSuccessMessage.value = 'Аватар успешно обновлен';
  } catch (err: any) {
    profileErrorMessage.value = err.response?.data?.message || 'Не удалось обновить аватар';
  }
}

// Удаление текущего аватара
async function handleRemoveAvatar() {
  if (!confirm('Вы уверены, что хотите удалить аватар?')) return;

  try {
    await apiClient.patch('/users/profile', {avatarUrl: null});
    if (authStore.user?.profile) {
      authStore.user.profile.avatarUrl = null;
    }
    profileSuccessMessage.value = 'Аватар удален';
  } catch (err: any) {
    profileErrorMessage.value = err.response?.data?.message || 'Ошибка при удалении аватара';
  }
}

// Сохранение текстовых данных профиля
async function handleUpdateProfile() {
  profileErrorMessage.value = null;
  profileSuccessMessage.value = null;
  isSavingProfile.value = true;

  try {
    const res = await apiClient.patch('/users/profile', {
      username: profileForm.username.trim(),
      bio: profileForm.bio.trim(),
    });

    if (authStore.user) {
      authStore.user.profile = {
        ...authStore.user.profile,
        ...res.data,
      };
    }
    profileSuccessMessage.value = 'Данные профиля успешно сохранены';
  } catch (err: any) {
    profileErrorMessage.value = err.response?.data?.message || 'Не удалось сохранить профиль';
  } finally {
    isSavingProfile.value = false;
  }
}

// Смена пароля учетной записи
async function handleChangePassword() {
  passwordErrorMessage.value = null;
  passwordSuccessMessage.value = null;

  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    passwordErrorMessage.value = 'Новые пароли не совпадают';
    return;
  }

  if (passwordForm.newPassword.length < 6) {
    passwordErrorMessage.value = 'Новый пароль должен содержать минимум 6 символов';
    return;
  }

  isChangingPassword.value = true;

  try {
    await apiClient.patch('/auth/change-password', {
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });

    passwordSuccessMessage.value = 'Пароль успешно изменен';
    passwordForm.currentPassword = '';
    passwordForm.newPassword = '';
    passwordForm.confirmPassword = '';
  } catch (err: any) {
    passwordErrorMessage.value = err.response?.data?.message || 'Неверный текущий пароль или ошибка сервера';
  } finally {
    isChangingPassword.value = false;
  }
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <!-- Заголовок секции -->
    <div class="border-b border-gray-100 pb-5">
      <h1 class="text-xl font-bold text-gray-900">
        Настройки профиля
      </h1>
      <p class="mt-1 text-xs text-gray-500">
        Управление персональными данными, аватаром и безопасностью
      </p>
    </div>

    <!-- 1. Секция Аватара -->
    <section class="flex flex-col gap-4 border-b border-gray-100 pb-8 sm:flex-row sm:items-center sm:gap-6">
      <div class="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-orange-50 ring-4 ring-gray-50">
        <img
            v-if="authStore.user?.profile?.avatarUrl"
            :src="authStore.user.profile.avatarUrl"
            :alt="authStore.user?.profile?.username || 'Аватар'"
            class="h-full w-full object-cover"
        />
        <span
            v-else
            class="text-3xl font-extrabold text-orange-600"
        >
          {{
            (authStore.user?.profile?.username || authStore.user?.email || 'U')[0].toUpperCase()
          }}
        </span>

        <div
            v-if="isAvatarUploading"
            class="absolute inset-0 flex items-center justify-center bg-black/50 text-white"
        >
          <font-awesome-icon
              :icon="['fas', 'spinner']"
              class="animate-spin text-lg"
          />
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <label
              class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700"
          >
            <font-awesome-icon :icon="['fas', 'camera']" />
            <span>Загрузить фото</span>
            <input
                type="file"
                accept="image/*"
                class="hidden"
                :disabled="isAvatarUploading"
                @change="handleAvatarUpload"
            />
          </label>

          <button
              v-if="authStore.user?.profile?.avatarUrl"
              type="button"
              class="rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
              @click="handleRemoveAvatar"
          >
            Удалить
          </button>
        </div>

        <p class="text-[11px] text-gray-400">
          JPG, PNG, WEBP или AVIF. Максимальный размер 2 МБ.
        </p>
        <span
            v-if="avatarError"
            class="text-xs text-rose-500"
        >{{ avatarError }}</span>
      </div>
    </section>

    <!-- 2. Секция Основной информации -->
    <section class="flex flex-col gap-4 border-b border-gray-100 pb-8">
      <h2 class="text-sm font-bold text-gray-900">
        Основная информация
      </h2>

      <div
          v-if="profileSuccessMessage"
          class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"
      >
        {{ profileSuccessMessage }}
      </div>
      <div
          v-if="profileErrorMessage"
          class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
      >
        {{ profileErrorMessage }}
      </div>

      <form
          @submit.prevent="handleUpdateProfile"
          class="flex flex-col gap-4 max-w-lg"
      >
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500">Email</label>
          <input
              type="email"
              :value="authStore.user?.email"
              disabled
              class="rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-xs text-gray-500 cursor-not-allowed"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500">Имя
            кулинара
          </label>
          <input
              v-model="profileForm.username"
              type="text"
              placeholder="Ваш никнейм или имя"
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500">О себе
          </label>
          <textarea
              v-model="profileForm.bio"
              rows="3"
              placeholder="Расскажите о своем кулинарном опыте или любимых блюдах..."
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none"
          ></textarea>
        </div>

        <div class="pt-2">
          <button
              type="submit"
              :disabled="isSavingProfile"
              class="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-50"
          >
            <font-awesome-icon
                v-if="isSavingProfile"
                :icon="['fas', 'spinner']"
                class="animate-spin"
            />
            <span>Сохранить профиль</span>
          </button>
        </div>
      </form>
    </section>

    <!-- 3. Секция Безопасности (Смена пароля) -->
    <section class="flex flex-col gap-4">
      <h2 class="text-sm font-bold text-gray-900">
        Безопасность
      </h2>

      <div
          v-if="passwordSuccessMessage"
          class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"
      >
        {{ passwordSuccessMessage }}
      </div>
      <div
          v-if="passwordErrorMessage"
          class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
      >
        {{ passwordErrorMessage }}
      </div>

      <form
          @submit.prevent="handleChangePassword"
          class="flex flex-col gap-4 max-w-lg"
      >
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500">Текущий
            пароль
          </label>
          <input
              v-model="passwordForm.currentPassword"
              type="password"
              required
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500">Новый
            пароль
          </label>
          <input
              v-model="passwordForm.newPassword"
              type="password"
              required
              minlength="6"
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500">Повторите
            новый пароль
          </label>
          <input
              v-model="passwordForm.confirmPassword"
              type="password"
              required
              minlength="6"
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div class="pt-2">
          <button
              type="submit"
              :disabled="isChangingPassword"
              class="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
          >
            <font-awesome-icon
                v-if="isChangingPassword"
                :icon="['fas', 'spinner']"
                class="animate-spin"
            />
            <span>Обновить пароль</span>
          </button>
        </div>
      </form>
    </section>
  </div>
</template>