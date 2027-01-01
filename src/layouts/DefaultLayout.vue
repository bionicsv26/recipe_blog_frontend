<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {RouterLink, useRoute, useRouter} from 'vue-router';
import {useAbility} from '@casl/vue';
import {useAuthStore} from '@/stores/auth.store';
import {Action} from '@/plugins/casl';
import {RouteName} from '@/router/route-names';

const router = useRouter();
const authStore = useAuthStore();
const caslAbility = useAbility();
const can = caslAbility.can.bind(caslAbility);

const searchQuery = ref('');
const isAuthenticated = computed(() => authStore.isAuthenticated);
const isAdmin = computed(() => authStore.isAdmin);
const canCreateRecipe = computed(() => can(Action.Create, 'Recipe'));

const handleSearch = () => {
  const term = searchQuery.value.trim();

  const route = useRoute();

  // Поле отражает поиск каталога: глубокая ссылка и «назад» не должны
  // оставлять строку пустой при отфильтрованном каталоге.
  watch(
    () => [route.name, route.query.search] as const,
    ([name, search]) => {
      if (name !== RouteName.recipes) return;
      searchQuery.value = typeof search === 'string' ? search : '';
    },
    {immediate: true},
  );

  // Пустой запрос — сброс фильтра, а не выход: иначе крестик очищает поле,
  // но каталог остаётся отфильтрованным.
  void router.push({
    name: RouteName.recipes,
    query: term ? {search: term} : {},
  });
};

const hasSearchQuery = computed(() => searchQuery.value.trim().length > 0);

function clearSearch() {
  searchQuery.value = '';
  handleSearch();
}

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
          :to="{name: RouteName.recipes}"
          class="text-xl font-bold text-orange-600 flex items-center gap-2 shrink-0"
        >
          <font-awesome-icon :icon="['fas', 'utensils']" />
          <span>RecipeBlog</span>
        </RouterLink>

        <!-- Поисковая строка -->
        <div class="hidden max-w-md flex-1 sm:block">
          <form class="relative" @submit.prevent="handleSearch">
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Поиск рецептов или ингредиентов..."
              class="w-full rounded-xl border border-transparent bg-gray-100 py-2 pl-9 pr-9 text-sm text-gray-900 transition placeholder:text-gray-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-200 motion-reduce:transition-none [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-orange-500 dark:focus:bg-slate-900 dark:focus:ring-orange-900/50"
            />
            <font-awesome-icon
              :icon="['fas', 'magnifying-glass']"
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400"
              aria-hidden="true"
            />
            <button
              v-if="hasSearchQuery"
              type="button"
              class="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 motion-reduce:transition-none dark:hover:bg-slate-700 dark:hover:text-slate-200"
              aria-label="Очистить поиск"
              @click="clearSearch"
            >
              <font-awesome-icon :icon="['fas', 'xmark']" class="text-[10px]" />
            </button>
          </form>
        </div>

        <!-- Навигация -->
        <nav class="hidden md:flex items-center gap-5 text-sm font-medium text-gray-600">
          <RouterLink
            :to="{name: RouteName.recipes}"
            class="hover:text-orange-600 transition"
            active-class="text-orange-600"
          >
            Рецепты
          </RouterLink>

          <RouterLink
            v-if="canCreateRecipe"
            :to="{name: RouteName.recipeCreate}"
            class="hover:text-orange-600 transition"
            active-class="text-orange-600"
          >
            Добавить рецепт
          </RouterLink>

          <RouterLink
            v-if="isAdmin"
            :to="{name: RouteName.adminDashboard}"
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
              :to="{name: RouteName.cabinetProfile}"
              class="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-orange-600 transition"
            >
              <div
                class="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs"
              >
                {{ authStore.displayName ? authStore.displayName[0].toUpperCase() : 'U' }}
              </div>
              <span class="hidden sm:inline">{{ authStore.displayName }}</span>
            </RouterLink>

            <button
              class="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
              @click="handleLogout"
            >
              Выйти
            </button>
          </template>
          <template v-else>
            <RouterLink
              :to="{name: RouteName.login}"
              class="px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:text-orange-600 transition"
            >
              Вход
            </RouterLink>
            <RouterLink
              :to="{name: RouteName.register}"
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
      <div class="max-w-7xl mx-auto px-4">&copy; 2026 RecipeBlog. Все права защищены.</div>
    </footer>
  </div>
</template>
