<script
    setup
    lang="ts"
>
import {computed, onMounted, reactive, ref, watch} from 'vue';
import {useAuthStore} from '@/stores/auth.store';
import {userApi} from '@/api/user.api';
import {
  updateProfileSchema,
  type UpdateProfileFormValues
} from '@/validation/profile.schema';
import {AppButton, AppInput, ImageUploader} from '@/components/ui';

const authStore = useAuthStore();
const user = computed(() => authStore.user);

const form = reactive<UpdateProfileFormValues>({
  username: '',
  firstName: '',
  lastName: '',
  bio: '',
  avatarUrl: null,
});

const avatarFile = ref<File | null>(null);
const isUploadingAvatar = ref<boolean>(false);
const errors = reactive<Partial<Record<keyof UpdateProfileFormValues, string>>>({});
const isSaving = ref<boolean>(false);
const successMessage = ref<string | null>(null);
const serverError = ref<string | null>(null);

const fillFormFromUser = () => {
  if (!user.value) return;

  const rawUser = user.value as any;
  form.username = rawUser.profile?.username || rawUser.username || '';
  form.firstName = rawUser.profile?.firstName || rawUser.firstName || '';
  form.lastName = rawUser.profile?.lastName || rawUser.lastName || '';
  form.bio = rawUser.profile?.bio || rawUser.bio || '';
  form.avatarUrl = rawUser.profile?.avatarUrl || rawUser.avatarUrl || null;
};

onMounted(() => {
  fillFormFromUser();
});

watch(
    () => user.value,
    () => {
      fillFormFromUser();
    },
    {immediate: true},
);

const clearFieldError = (field: keyof UpdateProfileFormValues) => {
  errors[field] = undefined;
  serverError.value = null;
  successMessage.value = null;
};

const handleAvatarSelected = async (file: File | null) => {
  if (!file) {
    form.avatarUrl = null;
    return;
  }

  isUploadingAvatar.value = true;
  serverError.value = null;

  try {
    const res = await userApi.uploadAvatar(file);
    form.avatarUrl = res.url;
    successMessage.value = 'Аватар загружен. Нажмите «Сохранить изменения» для применения.';
  } catch (err: any) {
    serverError.value = err.response?.data?.message || 'Не удалось загрузить изображение аватара';
    avatarFile.value = null;
  } finally {
    isUploadingAvatar.value = false;
  }
};

const removeCurrentAvatar = () => {
  form.avatarUrl = null;
  avatarFile.value = null;
};

const handleSaveProfile = async () => {
  serverError.value = null;
  successMessage.value = null;

  Object.keys(errors).forEach((key) => {
    errors[key as keyof UpdateProfileFormValues] = undefined;
  });

  const result = updateProfileSchema.safeParse(form);

  if (!result.success) {
    result.error.issues.forEach((issue) => {
      const field = issue.path[0] as keyof UpdateProfileFormValues;
      if (field && !errors[field]) {
        errors[field] = issue.message;
      }
    });
    return;
  }

  isSaving.value = true;
  try {
    const updated = await userApi.updateProfile(result.data);
    authStore.setUser(updated);
    successMessage.value = 'Профиль успешно сохранен';
  } catch (err: any) {
    if (err.response?.data?.message) {
      serverError.value = Array.isArray(err.response.data.message)
          ? err.response.data.message[0]
          : err.response.data.message;
    } else {
      serverError.value = 'Не удалось сохранить профиль. Попробуйте позже.';
    }
  } finally {
    isSaving.value = false;
  }
};
</script>

<template>
  <div class="max-w-2xl">
    <div class="mb-6 border-b border-gray-100 pb-4">
      <h1 class="text-xl font-bold text-gray-900">Настройки профиля</h1>
      <p class="text-sm text-gray-500 mt-0.5">
        Управляйте персональной информацией, аватаром и отображаемым именем
      </p>
    </div>

    <!-- Баннеры статуса -->
    <div
        v-if="successMessage"
        class="mb-5 p-3.5 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2"
    >
      <font-awesome-icon
          :icon="['fas', 'circle-check']"
          class="text-green-500 shrink-0"
      />
      <span>{{ successMessage }}</span>
    </div>

    <div
        v-if="serverError"
        class="mb-5 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2"
    >
      <font-awesome-icon
          :icon="['fas', 'circle-exclamation']"
          class="text-red-500 shrink-0"
      />
      <span>{{ serverError }}</span>
    </div>

    <!-- Блок аватара -->
    <div class="mb-8 p-5 bg-gray-50/70 border border-gray-100 rounded-2xl">
      <h2 class="text-sm font-semibold text-gray-800 mb-4">Фотография профиля
      </h2>

      <div class="flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <div class="relative group">
          <div
              v-if="form.avatarUrl"
              class="w-24 h-24 rounded-full overflow-hidden border-2 border-orange-500 shadow-sm bg-white"
          >
            <img
                :src="form.avatarUrl"
                alt="Аватар"
                class="w-full h-full object-cover"
            />
          </div>
          <div
              v-else
              class="w-24 h-24 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-2xl border-2 border-orange-200 select-none"
          >
            {{ (form.username || user?.email || 'U')[0]?.toUpperCase() }}
          </div>

          <button
              v-if="form.avatarUrl"
              type="button"
              class="absolute -top-1 -right-1 w-6 h-6 bg-red-600 text-white rounded-full flex items-center justify-center text-xs shadow hover:bg-red-700 transition"
              title="Удалить текущий аватар"
              @click="removeCurrentAvatar"
          >
            <font-awesome-icon :icon="['fas', 'xmark']" />
          </button>
        </div>

        <div class="flex-1 w-full max-w-sm">
          <ImageUploader
              v-model="avatarFile"
              label="Загрузить новое фото"
              :disabled="isUploadingAvatar"
              @update:model-value="handleAvatarSelected"
          />
          <p
              v-if="isUploadingAvatar"
              class="text-xs text-orange-600 mt-1 font-medium animate-pulse"
          >
            Загрузка на сервер...
          </p>
        </div>
      </div>
    </div>

    <!-- Форма профиля -->
    <form
        @submit.prevent="handleSaveProfile"
        class="space-y-4"
        novalidate
    >
      <AppInput
          :model-value="user?.email || ''"
          label="Электронная почта"
          type="email"
          disabled
          hint="Email привязан к аккаунту и не подлежит изменению"
      />

      <AppInput
          v-model="form.username"
          label="Имя пользователя"
          placeholder="chef_mario"
          required
          :error="errors.username"
          @input="clearFieldError('username')"
      />

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AppInput
            v-model="form.firstName"
            label="Имя"
            placeholder="Марио"
            :error="errors.firstName"
            @input="clearFieldError('firstName')"
        />

        <AppInput
            v-model="form.lastName"
            label="Фамилия"
            placeholder="Росси"
            :error="errors.lastName"
            @input="clearFieldError('lastName')"
        />
      </div>

      <div class="flex flex-col gap-1.5 text-left">
        <label
            for="profile-bio"
            class="text-sm font-medium text-gray-700"
        >
          О себе
        </label>
        <textarea
            id="profile-bio"
            v-model="form.bio"
            rows="4"
            placeholder="Расскажите о своем кулинарном опыте..."
            class="block w-full rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200 transition-colors"
            @input="clearFieldError('bio')"
        />
        <p
            v-if="errors.bio"
            class="text-xs text-red-600"
        >
          {{ errors.bio }}
        </p>
        <p
            v-else
            class="text-xs text-gray-500"
        >
          Максимум 300 символов
        </p>
      </div>

      <div class="pt-2">
        <AppButton
            type="submit"
            :loading="isSaving"
            :disabled="isSaving || isUploadingAvatar"
        >
          Сохранить изменения
        </AppButton>
      </div>
    </form>
  </div>
</template>