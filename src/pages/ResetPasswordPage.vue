<script
    setup
    lang="ts"
>
import {computed, reactive, ref} from 'vue';
import {RouterLink, useRoute} from 'vue-router';
import {authApi} from '@/api/auth.api';
import {
  resetPasswordSchema,
  type ResetPasswordFormValues
} from '@/validation/auth.schema';
import {AppButton, AppInput} from '@/components/ui';

const route = useRoute();
const token = computed(() => (route.query.token as string) || '');

const form = reactive<ResetPasswordFormValues>({
  password: '',
  confirmPassword: '',
});

const errors = reactive<Partial<Record<keyof ResetPasswordFormValues, string>>>({});
const isLoading = ref<boolean>(false);
const isSuccess = ref<boolean>(false);
const serverError = ref<string | null>(null);
const showPassword = ref<boolean>(false);

const clearFieldError = (field: keyof ResetPasswordFormValues) => {
  errors[field] = undefined;
  serverError.value = null;
};

const handleResetPassword = async () => {
  if (!token.value) {
    serverError.value = 'Токен сброса пароля отсутствует или недействителен';
    return;
  }

  serverError.value = null;
  Object.keys(errors).forEach((key) => {
    errors[key as keyof ResetPasswordFormValues] = undefined;
  });

  const result = resetPasswordSchema.safeParse(form);

  if (!result.success) {
    result.error.issues.forEach((issue) => {
      const field = issue.path[0] as keyof ResetPasswordFormValues;
      if (field && !errors[field]) {
        errors[field] = issue.message;
      }
    });
    return;
  }

  isLoading.value = true;

  try {
    await authApi.resetPassword(token.value, result.data.password);
    isSuccess.value = true;
  } catch (err: any) {
    if (err.response?.status === 400 || err.response?.status === 404) {
      serverError.value = 'Ссылка для сброса пароля недействительна или истек срок ее действия';
    } else if (err.response?.data?.message) {
      serverError.value = Array.isArray(err.response.data.message)
          ? err.response.data.message[0]
          : err.response.data.message;
    } else {
      serverError.value = 'Не удалось обновить пароль. Попробуйте запросить ссылку повторно.';
    }
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div>
    <!-- Экран успешной смены пароля -->
    <div
        v-if="isSuccess"
        class="text-center py-4 space-y-4"
    >
      <div class="w-14 h-14 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto text-2xl">
        <font-awesome-icon :icon="['fas', 'circle-check']" />
      </div>
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-gray-900">Пароль
          обновлен
        </h1>
        <p class="text-sm text-gray-500 mt-2 max-w-sm mx-auto">
          Ваш новый пароль успешно сохранен. Теперь вы можете войти в аккаунт.
        </p>
      </div>
      <div class="pt-4">
        <RouterLink to="/auth/login">
          <AppButton full-width>
            Перейти ко входу
          </AppButton>
        </RouterLink>
      </div>
    </div>

    <!-- Предупреждение об отсутствии токена в URL -->
    <div
        v-else-if="!token"
        class="text-center py-4 space-y-4"
    >
      <div class="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-2xl">
        <font-awesome-icon :icon="['fas', 'link-slash']" />
      </div>
      <div>
        <h1 class="text-xl font-bold tracking-tight text-gray-900">Неверная
          ссылка
        </h1>
        <p class="text-sm text-gray-500 mt-2 max-w-sm mx-auto">
          В ссылке отсутствует токен безопасности. Пожалуйста, запросите
          восстановление заново.
        </p>
      </div>
      <div class="pt-4 flex flex-col gap-2">
        <RouterLink to="/auth/forgot-password">
          <AppButton full-width>
            Запросить новую ссылку
          </AppButton>
        </RouterLink>
        <RouterLink
            to="/auth/login"
            class="text-sm font-medium text-gray-600 hover:text-gray-900 transition"
        >
          Вернуться ко входу
        </RouterLink>
      </div>
    </div>

    <!-- Форма создания нового пароля -->
    <template v-else>
      <div class="mb-6 text-center">
        <h1 class="text-2xl font-bold tracking-tight text-gray-900">Новый
          пароль
        </h1>
        <p class="text-sm text-gray-500 mt-1">
          Придумайте надежный пароль для вашей учетной записи
        </p>
      </div>

      <div
          v-if="serverError"
          class="mb-5 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2"
      >
        <font-awesome-icon
            :icon="['fas', 'circle-exclamation']"
            class="text-red-500 mt-0.5"
        />
        <span>{{ serverError }}</span>
      </div>

      <form
          @submit.prevent="handleResetPassword"
          class="space-y-4"
          novalidate
      >
        <AppInput
            v-model="form.password"
            label="Новый пароль"
            :type="showPassword ? 'text' : 'password'"
            placeholder="••••••••"
            autocomplete="new-password"
            required
            :error="errors.password"
            @input="clearFieldError('password')"
        >
          <template #icon-right>
            <button
                type="button"
                class="hover:text-gray-600 focus:outline-none transition"
                @click="showPassword = !showPassword"
                tabindex="-1"
            >
              <font-awesome-icon
                  :icon="showPassword ? ['fas', 'eye-slash'] : ['fas', 'eye']"
                  class="w-4 h-4 text-gray-400"
              />
            </button>
          </template>
        </AppInput>

        <AppInput
            v-model="form.confirmPassword"
            label="Подтверждение пароля"
            :type="showPassword ? 'text' : 'password'"
            placeholder="••••••••"
            autocomplete="new-password"
            required
            :error="errors.confirmPassword"
            @input="clearFieldError('confirmPassword')"
        />

        <div class="pt-2">
          <AppButton
              type="submit"
              full-width
              :loading="isLoading"
              :disabled="isLoading"
          >
            Сохранить пароль
          </AppButton>
        </div>
      </form>

      <div class="mt-6 text-center text-sm text-gray-500">
        Вспомнили пароль?
        <RouterLink
            to="/auth/login"
            class="font-medium text-orange-600 hover:text-orange-700 transition ml-1"
        >
          Вернуться ко входу
        </RouterLink>
      </div>
    </template>
  </div>
</template>