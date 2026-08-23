<script
    setup
    lang="ts"
>
import {computed} from 'vue';
import {RouterLink, useRouter} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';

const router = useRouter();
const authStore = useAuthStore();

const isAuthenticated = computed(() => authStore.isAuthenticated);
const user = computed(() => authStore.user);
const isChef = computed(() => authStore.isChef);
const isAdmin = computed(() => authStore.isAdmin);

const handleLogout = async () => {
  await authStore.logout();
};
</script>

<template>
  <div class="min-h-screen flex flex-col bg-gray-50 text-gray-900">
    <!-- Шапка сайта -->
    <header class="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <!-- Логотип -->
        <RouterLink
            to="/"
            class="text-xl font-bold text-orange-600 flex items-center gap-2"
        >
          <font-awesome-icon icon="utensils" />
          <span>RecipeBlog</span>
        </RouterLink>

        <!-- Навигация -->
        <nav class="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
          <RouterLink
              to="/"
              class="hover:text-orange-600 transition"
              active-class="text-orange-600"
          >
            Рецепты
          </RouterLink>
          <RouterLink
              v-if="isChef"
              to="/recipes/create"
              class="hover:text-orange-600 transition"
              active-class="text-orange-600"
          >
            Добавить рецепт
          </RouterLink>
          <RouterLink
              v-if="isAdmin"
              to="/admin"
              class="hover:text-orange-600 transition"
              active-class="text-orange-600"
          >
            Админ-панель
          </RouterLink>
        </nav>

        <!-- Блок профиля / Входа -->
        <div class="flex items-center gap-3">
          <template v-if="isAuthenticated">
            <span class="text-sm font-medium text-gray-700 hidden sm:inline">
              {{ user?.profile?.username || user?.email }}
            </span>
            <button
                @click="handleLogout"
                class="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            >
              Выйти
            </button>
          </template>
          <template v-else>
            <RouterLink
                to="/auth/login"
                class="px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:text-orange-600 transition"
            >
              Вход
            </RouterLink>
            <RouterLink
                to="/auth/register"
                class="px-3.5 py-1.5 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition shadow-sm"
            >
              Регистрация
            </RouterLink>
          </template>
        </div>
      </div>
    </header>

    <!-- Основной контент страницы -->
    <main class="flex-1">
      <slot />
    </main>

    <!-- Футер -->
    <footer class="bg-white border-t border-gray-200 py-6 text-center text-sm text-gray-500">
      <div class="max-w-7xl mx-auto px-4">
        &copy; 2026 RecipeBlog. Все права защищены.
      </div>
    </footer>
  </div>
</template>