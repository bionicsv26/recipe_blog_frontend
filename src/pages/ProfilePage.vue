<script
    setup
    lang="ts"
>
import {computed, onMounted, reactive, ref} from 'vue';
import {useAuthStore} from '@/stores/auth.store';
import {userApi} from '@/api/user.api';
import {
  updateProfileSchema,
  type UpdateProfileFormValues
} from '@/validation/profile.schema';
import {AppButton, AppInput} from '@/components/ui';

const authStore = useAuthStore();
const user = computed(() => authStore.user);

const form = reactive<UpdateProfileFormValues>({
  username: '',
  firstName: '',
  lastName: '',
  bio: '',
});

const errors = reactive<Partial<Record<keyof UpdateProfileFormValues, string>>>({});
const isSaving = ref<boolean>(false);
const successMessage = ref<string | null>(null);
const serverError = ref<string | null>(null);

const fillFormFromUser = () => {
  if (user.value) {
    form.username = user.value.profile?.username || '';
    form.bio = user.value.profile?.bio || '';
  }
};

onMounted(() => {
  fillFormFromUser();
});

const clearFieldError = (field: keyof UpdateProfileFormValues) => {
  errors[field] = undefined;
  serverError.value = null;
  successMessage.value = null;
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
    authStore.setUser(await userApi.updateProfile(result.data));
    successMessage.value = 'Профиль успешно обновлен';
  } catch (err: any) {
    if (err.response?.data?.message) {
      serverError.value = Array.isArray(err.response.data.message)
          ? err.response.data.message[0]
          : err.response.data.message;
    } else {
      serverError.value = 'Не удалось обновить профиль. Попробуйте позже.';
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
        Управляйте персональной информацией и отображаемым именем
      </p>
    </div>

    <!-- Баннеры статуса -->
    <div
        v-if="successMessage"
        class="mb-5 p-3.5 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2"
    >
      <font-awesome-icon
          :icon="['fas', 'circle-check']"
          class="text-green-500"
      />
      <span>{{ successMessage }}</span>
    </div>

    <div
        v-if="serverError"
        class="mb-5 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2"
    >
      <font-awesome-icon
          :icon="['fas', 'circle-exclamation']"
          class="text-red-500"
      />
      <span>{{ serverError }}</span>
    </div>

    <form
        @submit.prevent="handleSaveProfile"
        class="space-y-4"
        novalidate
    >
      <!-- Email (Только чтение) -->
      <AppInput
          :model-value="user?.email || ''"
          label="Электронная почта"
          type="email"
          disabled
          hint="Email привязан к аккаунту и не подлежит изменению"
      />

      <!-- Имя пользователя (Никнейм) -->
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

      <!-- Биография / О себе -->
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
            :disabled="isSaving"
        >
          Сохранить изменения
        </AppButton>
      </div>
    </form>
  </div>
</template>