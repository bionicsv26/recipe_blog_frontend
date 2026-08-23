<script
    setup
    lang="ts"
>
import {reactive, ref} from 'vue';
import {RouterLink, useRouter} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {
  registerSchema,
  type RegisterFormValues
} from '@/validation/auth.schema';
import {AppButton, AppInput} from '@/components/ui';

const router = useRouter();
const authStore = useAuthStore();

const form = reactive<RegisterFormValues>({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
});

const errors = reactive<Partial<Record<keyof RegisterFormValues, string>>>({});
const serverError = ref<string | null>(null);
const showPassword = ref<boolean>(false);

const clearFieldError = (field: keyof RegisterFormValues) => {
  errors[field] = undefined;
  serverError.value = null;
};

const handleRegister = async () => {
  serverError.value = null;
  Object.keys(errors).forEach((key) => {
    errors[key as keyof RegisterFormValues] = undefined;
  });

  const result = registerSchema.safeParse(form);

  if (!result.success) {
    result.error.issues.forEach((issue) => {
      const field = issue.path[0] as keyof RegisterFormValues;
      if (field && !errors[field]) {
        errors[field] = issue.message;
      }
    });
    return;
  }

  try {
    await authStore.register({
      username: result.data.username,
      email: result.data.email,
      password: result.data.password,
    });
    router.push({name: 'home'});
  } catch (err: any) {
    if (err.response?.status === 409) {
      serverError.value = 'Пользователь с таким email или именем уже зарегистрирован';
    } else if (err.response?.data?.message) {
      serverError.value = Array.isArray(err.response.data.message)
          ? err.response.data.message[0]
          : err.response.data.message;
    } else {
      serverError.value = 'Произошла ошибка при регистрации. Попробуйте позже.';
    }
  }
};
</script>

<template>
  <div>
    <div class="mb-6 text-center">
      <h1 class="text-2xl font-bold tracking-tight text-gray-900">Регистрация
      </h1>
      <p class="text-sm text-gray-500 mt-1">
        Создайте учетную запись, чтобы сохранять и публиковать рецепты
      </p>
    </div>

    <!-- Баннер серверной ошибки -->
    <div
        v-if="serverError"
        class="mb-5 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2"
    >
      <svg
          class="w-5 h-5 text-red-500 shrink-0 mt-0.5"
          fill="currentColor"
          viewBox="0 0 20 20"
      >
        <path
            fill-rule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
            clip-rule="evenodd"
        />
      </svg>
      <span>{{ serverError }}</span>
    </div>

    <form
        @submit.prevent="handleRegister"
        class="space-y-4"
        novalidate
    >
      <AppInput
          v-model="form.username"
          label="Имя пользователя"
          placeholder="chef_mario"
          autocomplete="username"
          required
          :error="errors.username"
          @input="clearFieldError('username')"
      />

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

      <AppInput
          v-model="form.password"
          label="Пароль"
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
            <svg
                v-if="!showPassword"
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
            >
              <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
            <svg
                v-else
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
            >
              <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
              />
            </svg>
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
            :loading="authStore.isLoading"
            :disabled="authStore.isLoading"
        >
          Зарегистрироваться
        </AppButton>
      </div>
    </form>

    <div class="mt-6 text-center text-sm text-gray-500">
      Уже есть аккаунт?
      <RouterLink
          to="/auth/login"
          class="font-medium text-orange-600 hover:text-orange-700 transition ml-1"
      >
        Войти
      </RouterLink>
    </div>
  </div>
</template>