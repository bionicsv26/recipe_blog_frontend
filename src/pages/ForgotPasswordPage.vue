<script setup lang="ts">
import {reactive, ref} from 'vue';
import {RouterLink} from 'vue-router';
import {authApi} from '@/api/auth.api';
import {forgotPasswordSchema, type ForgotPasswordFormValues} from '@/validation/auth.schema';
import {AppButton, AppInput} from '@/components/ui';
import {runAction} from '@/api/error-reporting';
import {RouteName} from '@/router/route-names';

const form = reactive<ForgotPasswordFormValues>({
  email: '',
});

const errors = reactive<Partial<Record<keyof ForgotPasswordFormValues, string>>>({});
const isLoading = ref<boolean>(false);
const isSubmitted = ref<boolean>(false);
const serverError = ref<string | null>(null);

const clearFieldError = (field: keyof ForgotPasswordFormValues) => {
  errors[field] = undefined;
  serverError.value = null;
};

const handleForgotPassword = async () => {
  serverError.value = null;
  Object.keys(errors).forEach((key) => {
    errors[key as keyof ForgotPasswordFormValues] = undefined;
  });

  const result = forgotPasswordSchema.safeParse(form);

  if (!result.success) {
    result.error.issues.forEach((issue) => {
      const field = issue.path[0] as keyof ForgotPasswordFormValues;
      if (field && !errors[field]) {
        errors[field] = issue.message;
      }
    });
    return;
  }

  const res = await runAction(() => authApi.forgotPassword(result.data), {
    fallback: 'Не удалось отправить ссылку для сброса. Попробуйте позже.',
    channel: 'inline',
    loading: isLoading,
  });

  if (!res.ok) {
    serverError.value = res.message;
    return;
  }

  isSubmitted.value = true;
};
</script>

<template>
  <div>
    <!-- Экран успешной отправки ссылки -->
    <div v-if="isSubmitted" class="text-center py-4 space-y-4">
      <div
        class="w-14 h-14 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto text-2xl"
      >
        <font-awesome-icon :icon="['fas', 'envelope-open-text']" />
      </div>
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-gray-900">Проверьте почту</h1>
        <p class="text-sm text-gray-500 mt-2 max-w-sm mx-auto">
          Мы отправили инструкцию и ссылку для сброса пароля на адрес
          <span class="font-medium text-gray-800 block mt-1">{{ form.email }}</span>
        </p>
      </div>
      <div class="pt-4 flex flex-col gap-2">
        <AppButton variant="secondary" full-width @click="isSubmitted = false">
          Отправить повторно
        </AppButton>
        <RouterLink
          :to="{name: RouteName.login}"
          class="text-sm font-medium text-orange-600 hover:text-orange-700 transition"
        >
          Вернуться ко входу
        </RouterLink>
      </div>
    </div>

    <!-- Форма ввода Email -->
    <template v-else>
      <div class="mb-6 text-center">
        <h1 class="text-2xl font-bold tracking-tight text-gray-900">Восстановление пароля</h1>
        <p class="text-sm text-gray-500 mt-1">
          Укажите ваш email, и мы отправим ссылку для создания нового пароля
        </p>
      </div>

      <div
        v-if="serverError"
        class="mb-5 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2"
      >
        <font-awesome-icon :icon="['fas', 'circle-exclamation']" class="text-red-500 mt-0.5" />
        <span>{{ serverError }}</span>
      </div>

      <form class="space-y-4" novalidate @submit.prevent="handleForgotPassword">
        <AppInput
          v-model="form.email"
          label="Электронная почта"
          type="email"
          placeholder="example@mail.com"
          autocomplete="email"
          required
          :error="errors.email"
          @input="clearFieldError('email')"
        />

        <div class="pt-2">
          <AppButton type="submit" full-width :loading="isLoading" :disabled="isLoading">
            Отправить ссылку
          </AppButton>
        </div>
      </form>

      <div class="mt-6 text-center text-sm text-gray-500">
        Вспомнили пароль?
        <RouterLink
          :to="{name: RouteName.login}"
          class="font-medium text-orange-600 hover:text-orange-700 transition ml-1"
        >
          Вернуться ко входу
        </RouterLink>
      </div>
    </template>
  </div>
</template>
