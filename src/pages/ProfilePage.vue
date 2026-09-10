<script
    setup
    lang="ts"
>
import {ref, reactive, onMounted} from 'vue';
import {useAuthStore} from '@/stores/auth.store';
import {userApi} from '@/api/user.api';
import {authApi} from '@/api/auth.api';
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/validation/auth.schema';
import {
  updateProfileSchema,
  type UpdateProfileFormValues,
} from '@/validation/profile.schema';
import ImageUploader from '@/components/common/ImageUploader.vue';

const authStore = useAuthStore();

const isSavingProfile = ref(false);
const isChangingPassword = ref(false);
const profileSuccessMessage = ref<string | null>(null);
const profileErrorMessage = ref<string | null>(null);
const passwordSuccessMessage = ref<string | null>(null);
const passwordErrorMessage = ref<string | null>(null);

const avatarUrl = ref<string | null>(null);

// Форма профиля
const profileForm = reactive<UpdateProfileFormValues>({
  username: '',
  firstName: '',
  lastName: '',
  bio: '',
});

// Ошибки полей профиля
const profileFieldErrors = reactive<Partial<Record<keyof UpdateProfileFormValues, string>>>({
  username: '',
  firstName: '',
  lastName: '',
  bio: '',
});

// Форма смены пароля
const passwordForm = reactive<ChangePasswordFormValues>({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
});

// Ошибки валидации под конкретными полями смены пароля
const passwordFieldErrors = reactive<Partial<Record<keyof ChangePasswordFormValues, string>>>({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
});

onMounted(() => {
  if (authStore.user) {
    profileForm.username = authStore.user.profile?.username || '';
    profileForm.firstName = authStore.user.profile?.firstName || '';
    profileForm.lastName = authStore.user.profile?.lastName || '';
    profileForm.bio = authStore.user.profile?.bio || '';
    avatarUrl.value = authStore.user.profile?.avatarUrl || null;
  }
});

// Автоматическое сохранение аватара через userApi
async function handleAvatarChanged(newUrl: string | null) {
  profileErrorMessage.value = null;
  profileSuccessMessage.value = null;
  avatarUrl.value = newUrl;

  try {
    const updatedProfile = await userApi.updateProfile({avatarUrl: newUrl});
    if (authStore.user) {
      authStore.user.profile = {
        ...authStore.user.profile,
        ...updatedProfile,
      };
    }
    profileSuccessMessage.value = newUrl ? 'Аватар успешно обновлен' : 'Аватар удален';
  } catch (err: any) {
    profileErrorMessage.value = err.response?.data?.message || 'Не удалось обновить аватар';
  }
}

// Сохранение данных профиля через userApi
async function handleUpdateProfile() {
  profileErrorMessage.value = null;
  profileSuccessMessage.value = null;
  profileFieldErrors.username = '';
  profileFieldErrors.firstName = '';
  profileFieldErrors.lastName = '';
  profileFieldErrors.bio = '';

  // Клиентская валидация через updateProfileSchema
  const validationResult = updateProfileSchema.safeParse(profileForm);
  if (!validationResult.success) {
    const issues = validationResult.error.issues || [];
    issues.forEach((issue) => {
      const field = issue.path[0] as keyof UpdateProfileFormValues;
      if (field && !profileFieldErrors[field]) {
        profileFieldErrors[field] = issue.message;
      }
    });
    return;
  }

  isSavingProfile.value = true;

  try {
    const updatedProfile = await userApi.updateProfile({
      username: profileForm.username.trim(),
      firstName: profileForm.firstName?.trim() || undefined,
      lastName: profileForm.lastName?.trim() || undefined,
      bio: profileForm.bio?.trim() || undefined,
    });

    if (authStore.user) {
      authStore.user.profile = {
        ...authStore.user.profile,
        ...updatedProfile,
      };
    }
    profileSuccessMessage.value = 'Данные профиля успешно сохранены';
  } catch (err: any) {
    profileErrorMessage.value = err.response?.data?.message || 'Не удалось сохранить профиль';
  } finally {
    isSavingProfile.value = false;
  }
}

// Смена пароля с клиентской точечной валидацией
async function handleChangePassword() {
  passwordErrorMessage.value = null;
  passwordSuccessMessage.value = null;
  passwordFieldErrors.currentPassword = '';
  passwordFieldErrors.newPassword = '';
  passwordFieldErrors.confirmPassword = '';

  // Проверяем форму через Zod-схему на клиенте до отправки запроса
  const validationResult = changePasswordSchema.safeParse(passwordForm);
  if (!validationResult.success) {
    const issues = validationResult.error.issues || [];
    issues.forEach((issue) => {
      const field = issue.path[0] as keyof ChangePasswordFormValues;
      if (field && !passwordFieldErrors[field]) {
        passwordFieldErrors[field] = issue.message;
      }
    });
    return;
  }

  isChangingPassword.value = true;

  try {
    await authApi.changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });

    passwordSuccessMessage.value = 'Пароль успешно изменен';
    passwordForm.currentPassword = '';
    passwordForm.newPassword = '';
    passwordForm.confirmPassword = '';
  } catch (err: any) {
    const errorData = err.response?.data;
    passwordErrorMessage.value = errorData?.message || 'Неверный текущий пароль или ошибка сервера';
  } finally {
    isChangingPassword.value = false;
  }
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <!-- Заголовок секции -->
    <div class="border-b border-gray-100 pb-5 dark:border-slate-800">
      <h1 class="text-xl font-bold text-gray-900 dark:text-slate-100">
        Настройки профиля
      </h1>
      <p class="mt-1 text-xs text-gray-500 dark:text-slate-400">
        Управление персональными данными, аватаром и безопасностью
      </p>
    </div>

    <!-- 1. Секция Аватара -->
    <section class="border-b border-gray-100 pb-8 dark:border-slate-800">
      <ImageUploader
          :model-value="avatarUrl"
          folder="avatars"
          variant="avatar"
          label="Аватар профиля"
          :max-size-mb="2"
          @update:model-value="handleAvatarChanged"
      />
    </section>

    <!-- 2. Секция Основной информации -->
    <section class="flex flex-col gap-4 border-b border-gray-100 pb-8 dark:border-slate-800">
      <h2 class="text-sm font-bold text-gray-900 dark:text-slate-100">
        Основная информация
      </h2>

      <div
          v-if="profileSuccessMessage"
          class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
      >
        {{ profileSuccessMessage }}
      </div>
      <div
          v-if="profileErrorMessage"
          class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
      >
        {{ profileErrorMessage }}
      </div>

      <form
          @submit.prevent="handleUpdateProfile"
          class="flex max-w-lg flex-col gap-4"
      >
        <!-- Email (только для чтения) -->
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">
            Email
          </label>
          <input
              type="email"
              :value="authStore.user?.email"
              disabled
              class="cursor-not-allowed rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-xs text-gray-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400"
          />
        </div>

        <!-- Имя и Фамилия в 2 колонки -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <!-- Имя -->
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">
              Имя
            </label>
            <input
                v-model="profileForm.firstName"
                type="text"
                placeholder="Ваше имя"
                class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <span
                v-if="profileFieldErrors.firstName"
                class="text-[11px] text-rose-500 dark:text-rose-400"
            >
              {{ profileFieldErrors.firstName }}
            </span>
          </div>

          <!-- Фамилия -->
          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">
              Фамилия
            </label>
            <input
                v-model="profileForm.lastName"
                type="text"
                placeholder="Ваша фамилия"
                class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <span
                v-if="profileFieldErrors.lastName"
                class="text-[11px] text-rose-500 dark:text-rose-400"
            >
              {{ profileFieldErrors.lastName }}
            </span>
          </div>
        </div>

        <!-- Username / Имя кулинара -->
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">
            Имя кулинара (никнейм)
          </label>
          <input
              v-model="profileForm.username"
              type="text"
              placeholder="Ваш никнейм"
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <span
              v-if="profileFieldErrors.username"
              class="text-[11px] text-rose-500 dark:text-rose-400"
          >
            {{ profileFieldErrors.username }}
          </span>
        </div>

        <!-- О себе -->
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">
            О себе
          </label>
          <textarea
              v-model="profileForm.bio"
              rows="3"
              placeholder="Расскажите о своем кулинарном опыте или любимых блюдах..."
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          ></textarea>
          <span
              v-if="profileFieldErrors.bio"
              class="text-[11px] text-rose-500 dark:text-rose-400"
          >
            {{ profileFieldErrors.bio }}
          </span>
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
      <h2 class="text-sm font-bold text-gray-900 dark:text-slate-100">
        Безопасность
      </h2>

      <div
          v-if="passwordSuccessMessage"
          class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
      >
        {{ passwordSuccessMessage }}
      </div>
      <div
          v-if="passwordErrorMessage"
          class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
      >
        {{ passwordErrorMessage }}
      </div>

      <form
          @submit.prevent="handleChangePassword"
          class="flex max-w-lg flex-col gap-4"
      >
        <!-- Текущий пароль -->
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">
            Текущий пароль
          </label>
          <input
              v-model="passwordForm.currentPassword"
              type="password"
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <span
              v-if="passwordFieldErrors.currentPassword"
              class="text-[11px] text-rose-500 dark:text-rose-400"
          >
            {{ passwordFieldErrors.currentPassword }}
          </span>
        </div>

        <!-- Новый пароль -->
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">
            Новый пароль
          </label>
          <input
              v-model="passwordForm.newPassword"
              type="password"
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <span
              v-if="passwordFieldErrors.newPassword"
              class="text-[11px] text-rose-500 dark:text-rose-400"
          >
            {{ passwordFieldErrors.newPassword }}
          </span>
        </div>

        <!-- Подтверждение пароля -->
        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">
            Повторите новый пароль
          </label>
          <input
              v-model="passwordForm.confirmPassword"
              type="password"
              class="rounded-xl border border-gray-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <span
              v-if="passwordFieldErrors.confirmPassword"
              class="text-[11px] text-rose-500 dark:text-rose-400"
          >
            {{ passwordFieldErrors.confirmPassword }}
          </span>
        </div>

        <div class="pt-2">
          <button
              type="submit"
              :disabled="isChangingPassword"
              class="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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