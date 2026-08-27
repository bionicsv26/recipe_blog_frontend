<script
    setup
    lang="ts"
>
import {computed, ref} from 'vue';
import {RouterLink, useRouter} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {Role} from '@/types/auth.types';

const router = useRouter();
const authStore = useAuthStore();

const searchQuery = ref('');
const isAuthenticated = computed(() => authStore.isAuthenticated);
const user = computed(() => authStore.user);
const isChef = computed(() => authStore.isChef);
const isAdmin = computed(() => authStore.isAdmin);

// Доступ к кнопке имеют роли CHEF, MODERATOR и ADMIN
const canCreateRecipe = computed(() => {
  const role = authStore.user?.role;
  return role === Role.CHEF || role === Role.MODERATOR || role === Role.ADMIN || role === Role.USER;
});

const handleSearch = () => {
  if (searchQuery.value.trim()) {
    router.push({path: '/', query: {search: searchQuery.value.trim()}});
  }
};

const handleLogout = async () => {
  await authStore.logout();
};
</script>

<template>
  <div class="min-h-screen flex flex-col bg-gray-50 text-gray-900">
    <header class="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <!-- Логотип -->
        <RouterLink
            to="/"
            class="text-xl font-bold text-orange-600 flex items-center gap-2 shrink-0"
        >
          <font-awesome-icon :icon="['fas', 'utensils']" />
          <span>RecipeBlog</span>
        </RouterLink>

        <!-- Поисковая строка -->
        <div class="flex-1 max-w-md hidden sm:block">
          <form
              @submit.prevent="handleSearch"
              class="relative"
          >
            <input
                v-model="searchQuery"
                type="search"
                placeholder="Поиск рецептов или ингредиентов..."
                class="w-full bg-gray-100 border border-transparent rounded-xl pl-9 pr-4 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-200 focus:outline-none transition"
            />
            <font-awesome-icon
                :icon="['fas', 'magnifying-glass']"
                class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"
            />
          </form>
        </div>

        <!-- Навигация -->
        <nav class="hidden md:flex items-center gap-5 text-sm font-medium text-gray-600">
          <RouterLink
              to="/"
              class="hover:text-orange-600 transition"
              active-class="text-orange-600"
          >
            Рецепты
          </RouterLink>
          <RouterLink
              v-if="canCreateRecipe"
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
            <RouterLink
                to="/cabinet/profile"
                class="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-orange-600 transition"
            >
              <div class="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs">
                {{
                  authStore.displayName ? authStore.displayName[0].toUpperCase() : 'U'
                }}
              </div>
              <span class="hidden sm:inline">{{ authStore.displayName }}</span>
            </RouterLink>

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

    <main class="flex-1">
      <slot />
    </main>

    <footer class="bg-white border-t border-gray-200 py-6 text-center text-sm text-gray-500">
      <div class="max-w-7xl mx-auto px-4">
        &copy; 2026 RecipeBlog. Все права защищены.
      </div>
    </footer>
  </div>
</template>