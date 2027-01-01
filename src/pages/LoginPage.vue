<script setup lang="ts">
import {reactive, ref} from 'vue';
import {RouterLink, useRoute, useRouter} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {loginSchema, type LoginFormValues} from '@/validation/auth.schema';
import {AppButton, AppInput} from '@/components/ui';
import {getErrorStatus} from '@/api/error';
import {reportError} from '@/api/error-reporting';
import {RouteName} from '@/router/route-names';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const form = reactive<LoginFormValues>({
  email: '',
  password: '',
});

const errors = reactive<Partial<Record<keyof LoginFormValues, string>>>({});
const serverError = ref<string | null>(null);
const showPassword = ref<boolean>(false);

const clearFieldError = (field: keyof LoginFormValues) => {
  errors[field] = undefined;
  serverError.value = null;
};

const handleLogin = async () => {
  serverError.value = null;
  Object.keys(errors).forEach((key) => {
    errors[key as keyof LoginFormValues] = undefined;
  });

  const result = loginSchema.safeParse(form);

  if (!result.success) {
    result.error.issues.forEach((issue) => {
      const field = issue.path[0] as keyof LoginFormValues;
      if (field && !errors[field]) {
        errors[field] = issue.message;
      }
    });
    return;
  }

  try {
    await authStore.login({
      email: result.data.email,
      password: result.data.password,
    });

    const redirectPath = (route.query.redirect as string) || '/';
    void router.push(redirectPath);
  } catch (err: unknown) {
    serverError.value =
      getErrorStatus(err) === 401
        ? 'Неверный email или пароль'
        : reportError(err, {
            fallback: 'Не удалось войти в аккаунт. Проверьте подключение к сети.',
            channel: 'inline',
          });
  }
};
</script>

<template>
  <div>
    <div class="mb-6 text-center">
      <h1 class="text-2xl font-bold tracking-tight text-gray-900">Вход в аккаунт</h1>
      <p class="text-sm text-gray-500 mt-1">
        Введите учетные данные для доступа к вашим рецептам и закладкам
      </p>
    </div>

    <!-- Баннер серверной ошибки -->
    <div
      v-if="serverError"
      class="mb-5 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2"
    >
      <font-awesome-icon
        :icon="['fas', 'circle-exclamation']"
        class="text-red-500 mt-0.5 shrink-0"
      />
      <span>{{ serverError }}</span>
    </div>

    <form class="space-y-4" novalidate @submit.prevent="handleLogin">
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

      <div>
        <AppInput
          v-model="form.password"
          label="Пароль"
          :type="showPassword ? 'text' : 'password'"
          placeholder="••••••••"
          autocomplete="current-password"
          required
          :error="errors.password"
          @input="clearFieldError('password')"
        >
          <template #icon-right>
            <button
              type="button"
              class="hover:text-gray-600 focus:outline-none transition"
              tabindex="-1"
              @click="showPassword = !showPassword"
            >
              <font-awesome-icon
                :icon="showPassword ? ['fas', 'eye-slash'] : ['fas', 'eye']"
                class="w-4 h-4 text-gray-400"
              />
            </button>
          </template>
        </AppInput>

        <!-- Ссылка восстановления пароля -->
        <div class="flex justify-end mt-1.5">
          <RouterLink
            :to="{name: RouteName.forgotPassword}"
            class="text-xs font-medium text-orange-600 hover:text-orange-700 transition"
          >
            Забыли пароль?
          </RouterLink>
        </div>
      </div>

      <div class="pt-2">
        <AppButton
          type="submit"
          full-width
          :loading="authStore.isLoading"
          :disabled="authStore.isLoading"
        >
          Войти
        </AppButton>
      </div>
    </form>

    <div class="mt-6 text-center text-sm text-gray-500">
      Нет аккаунта?
      <RouterLink
        :to="{name: RouteName.register}"
        class="font-medium text-orange-600 hover:text-orange-700 transition ml-1"
      >
        Зарегистрироваться
      </RouterLink>
    </div>
  </div>
</template>
