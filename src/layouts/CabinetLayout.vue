<script setup lang="ts">
import {computed} from 'vue';
import {RouterLink, useRouter, type RouteLocationRaw} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import UserAvatar from '@/components/common/UserAvatar.vue';
import {RouteName} from '@/router/route-names';

const router = useRouter();
const authStore = useAuthStore();

const user = computed(() => authStore.user);
const isChef = computed(() => authStore.isChef);
const isAdmin = computed(() => authStore.isAdmin);

interface CabinetNavItem {
  name: string;
  to: RouteLocationRaw;
  icon: string[];
}

const navItems = computed<CabinetNavItem[]>(() => {
  const items: CabinetNavItem[] = [
    {
      name: 'Профиль',
      to: {name: RouteName.cabinetProfile},
      icon: ['fas', 'user'],
    },
    {
      name: 'Избранное',
      to: {name: RouteName.cabinetFavorites},
      icon: ['fas', 'bookmark'],
    },
  ];

  if (isChef.value) {
    items.push({
      name: 'Мои рецепты',
      to: {name: RouteName.cabinetRecipes},
      icon: ['fas', 'book-open'],
    });
  }

  if (isAdmin.value) {
    items.push({
      name: 'Админ-панель',
      to: {name: RouteName.adminDashboard},
      icon: ['fas', 'shield-halved'],
    });
  }

  return items;
});

const handleLogout = async () => {
  await authStore.logout();
  void router.push({name: RouteName.login});
};
</script>

<template>
  <div class="min-h-screen flex flex-col bg-gray-50 text-gray-900">
    <!-- Шапка сайта -->
    <header class="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <RouterLink
          :to="{name: RouteName.recipes}"
          class="text-xl font-bold text-orange-600 flex items-center gap-2"
        >
          <font-awesome-icon :icon="['fas', 'utensils']" />
          <span>RecipeBlog</span>
        </RouterLink>

        <div class="flex items-center gap-4">
          <RouterLink
            :to="{name: RouteName.recipes}"
            class="text-sm font-medium text-gray-600 hover:text-orange-600 transition hidden sm:inline"
          >
            К рецептам
          </RouterLink>
          <button
            type="button"
            class="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
            @click="handleLogout"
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
        <aside
          class="md:col-span-1 bg-white p-4 rounded-2xl shadow-sm border border-gray-200 space-y-4"
        >
          <!-- Карточка пользователя в сайдбаре -->
          <div class="flex items-center gap-3 p-2 border-b border-gray-100 pb-4">
            <UserAvatar
              :src="user?.profile?.avatarUrl"
              :name="user?.profile?.username || user?.email"
              size="xl"
              :ring="1"
              tone="orange"
            />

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
              :key="item.name"
              :to="item.to"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-orange-600 transition"
              active-class="bg-orange-50 text-orange-600 font-semibold"
            >
              <font-awesome-icon :icon="item.icon" class="w-4 h-4" />
              <span>{{ item.name }}</span>
            </RouterLink>
          </nav>
        </aside>

        <!-- Рабочая область страницы кабинета -->
        <main
          class="md:col-span-3 bg-white p-6 rounded-2xl shadow-sm border border-gray-200 min-h-[500px]"
        >
          <slot />
        </main>
      </div>
    </div>

    <!-- Футер -->
    <footer class="bg-white border-t border-gray-200 py-6 text-center text-sm text-gray-500">
      <div class="max-w-7xl mx-auto px-4">&copy; 2026 RecipeBlog. Все права защищены.</div>
    </footer>
  </div>
</template>
