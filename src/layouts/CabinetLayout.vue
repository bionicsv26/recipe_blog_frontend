<script
    setup
    lang="ts"
>
import {computed} from 'vue';
import {RouterLink, useRouter} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';

const router = useRouter();
const authStore = useAuthStore();

const user = computed(() => authStore.user);
const isChef = computed(() => authStore.isChef);
const isAdmin = computed(() => authStore.isAdmin);

const navItems = computed(() => {
  const items = [
    {
      name: 'Профиль',
      to: '/cabinet/profile',
      icon: ['fas', 'user'],
    },
    {
      name: 'Избранное',
      to: '/cabinet/favorites',
      icon: ['fas', 'bookmark'],
    },
  ];

  if (isChef.value) {
    items.push({
      name: 'Мои рецепты',
      to: '/cabinet/recipes',
      icon: ['fas', 'book-open'],
    });
  }

  if (isAdmin.value) {
    items.push({
      name: 'Админ-панель',
      to: '/admin',
      icon: ['fas', 'shield-halved'],
    });
  }

  return items;
});

const handleLogout = async () => {
  await authStore.logout();
  router.push('/auth/login');
};
</script>

<template>
  <div class="min-h-screen flex flex-col bg-gray-50 text-gray-900">
    <!-- Шапка сайта -->
    <header class="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <RouterLink
            to="/"
            class="text-xl font-bold text-orange-600 flex items-center gap-2"
        >
          <font-awesome-icon :icon="['fas', 'utensils']" />
          <span>RecipeBlog</span>
        </RouterLink>

        <div class="flex items-center gap-4">
          <RouterLink
              to="/recipes"
              class="text-sm font-medium text-gray-600 hover:text-orange-600 transition hidden sm:inline"
          >
            К рецептам
          </RouterLink>
          <button
              type="button"
              @click="handleLogout"
              class="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
          >
            Выйти
          </button>
        </div>
      </div>
    </header>

    <!-- Основная сетка кабинета -->
    <div class="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        <!-- Боковое меню (Sidebar) -->
        <aside class="md:col-span-1 bg-white p-4 rounded-2xl shadow-sm border border-gray-200 space-y-4">
          <!-- Карточка пользователя в сайдбаре -->
          <div class="flex items-center gap-3 p-2 border-b border-gray-100 pb-4">
            <img
                v-if="user?.profile?.avatarUrl"
                :src="user.profile.avatarUrl"
                :alt="user.profile.username || 'Аватар'"
                class="w-11 h-11 rounded-full object-cover ring-1 ring-gray-200 shrink-0"
            />
            <div
                v-else
                class="w-11 h-11 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-lg shrink-0"
            >
              {{
                (user?.profile?.username || user?.email || 'U')[0].toUpperCase()
              }}
            </div>

            <div class="min-w-0">
              <p class="text-sm font-semibold text-gray-900 truncate">
                {{ user?.profile?.username || 'Кулинар' }}
              </p>
              <p class="text-xs text-gray-500 truncate">
                {{ user?.email }}
              </p>
            </div>
          </div>

          <!-- Список ссылок сайдбара -->
          <nav class="space-y-1">
            <RouterLink
                v-for="item in navItems"
                :key="item.to"
                :to="item.to"
                class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-orange-600 transition"
                active-class="bg-orange-50 text-orange-600 font-semibold"
            >
              <font-awesome-icon
                  :icon="item.icon"
                  class="w-4 h-4"
              />
              <span>{{ item.name }}</span>
            </RouterLink>
          </nav>
        </aside>

        <!-- Рабочая область страницы кабинета -->
        <main class="md:col-span-3 bg-white p-6 rounded-2xl shadow-sm border border-gray-200 min-h-[500px]">
          <slot />
        </main>
      </div>
    </div>

    <!-- Футер -->
    <footer class="bg-white border-t border-gray-200 py-6 text-center text-sm text-gray-500">
      <div class="max-w-7xl mx-auto px-4">
        &copy; 2026 RecipeBlog. Все права защищены.
      </div>
    </footer>
  </div>
</template>