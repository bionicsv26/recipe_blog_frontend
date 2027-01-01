<script setup lang="ts">
import {computed, onMounted, ref} from 'vue';
import {RouterLink} from 'vue-router';
import {useFavoritesStore} from '@/stores/favorites.store';
import RecipeCard from '@/components/recipes/RecipeCard.vue';
import BasePagination from '@/components/common/BasePagination.vue';
import {runAction} from '@/api/error-reporting';
import {recipesLabel} from '@/utils/pluralize';
import {scrollToListTop} from '@/utils/scroll-to-anchor';
import {RouteName} from '@/router/route-names';

const favoritesStore = useFavoritesStore();
const currentPage = ref(1);
const listAnchor = ref<HTMLElement | null>(null);

const total = computed(() => favoritesStore.meta?.total ?? 0);
const totalPages = computed(() => favoritesStore.meta?.totalPages ?? 1);
const limit = computed(() => favoritesStore.meta?.limit ?? 12);

const rangeStart = computed(() =>
  total.value === 0 ? 0 : (currentPage.value - 1) * limit.value + 1,
);
const rangeEnd = computed(() => Math.min(currentPage.value * limit.value, total.value));

const summary = computed(() => {
  if (favoritesStore.isLoading && total.value === 0) return 'Загружаем закладки';
  if (total.value === 0) return 'Пока ничего не сохранено';
  return `${rangeStart.value}–${rangeEnd.value} из ${total.value} ${recipesLabel(total.value)}`;
});

async function loadFavorites(page = 1) {
  currentPage.value = page;
  await favoritesStore.fetchFavorites(page);
}

async function handlePageChange(page: number) {
  if (page === currentPage.value) return;
  await loadFavorites(page);
  scrollToListTop(listAnchor.value);
}

async function handleRemoveFavorite(recipeId: string) {
  const res = await runAction(() => favoritesStore.toggleFavorite(recipeId), {
    fallback: 'Не удалось удалить рецепт из закладок',
  });

  if (!res.ok) return;

  const meta = favoritesStore.meta;
  if (meta) {
    meta.total = Math.max(0, meta.total - 1);
    meta.totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));
  }

  if (favoritesStore.favorites.length === 0 && currentPage.value > 1) {
    await loadFavorites(currentPage.value - 1);
    return;
  }

  if (currentPage.value > totalPages.value) {
    await loadFavorites(totalPages.value);
  }
}

onMounted(() => {
  void loadFavorites(1);
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 py-8 dark:bg-slate-950">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div
        class="mb-8 flex flex-col gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
      >
        <div>
          <h1
            class="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100"
          >
            Избранные рецепты
          </h1>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
            {{ summary }}
          </p>
        </div>

        <RouterLink
          v-if="total > 0"
          :to="{name: RouteName.recipes}"
          class="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 motion-reduce:transition-none sm:self-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200 dark:focus-visible:ring-offset-slate-950"
        >
          <font-awesome-icon :icon="['fas', 'utensils']" />
          <span>Найти ещё рецепты</span>
        </RouterLink>
      </div>

      <!-- Якорь прокрутки: scroll-mt задаёт отступ под фиксированную шапку -->
      <div ref="listAnchor" class="scroll-mt-24">
        <BasePagination
          v-if="!favoritesStore.isLoading && totalPages > 1"
          compact
          :page="currentPage"
          :total-pages="totalPages"
          class="mb-4"
          @update:page="handlePageChange"
        />
      </div>

      <div
        v-if="favoritesStore.error"
        class="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
      >
        <div class="flex items-center gap-2">
          <font-awesome-icon icon="circle-exclamation" />
          <span>{{ favoritesStore.error }}</span>
        </div>
      </div>

      <div
        v-if="favoritesStore.isLoading"
        class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        <div
          v-for="i in 8"
          :key="i"
          class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse dark:border-slate-800 dark:bg-slate-900"
        >
          <div class="aspect-[16/10] w-full bg-slate-200 dark:bg-slate-800" />
          <div class="flex flex-col gap-3 p-4">
            <div class="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div class="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
            <div class="mt-2 flex justify-between">
              <div class="h-3 w-1/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div class="h-3 w-1/4 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        </div>
      </div>

      <div
        v-else-if="favoritesStore.favorites.length > 0"
        class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        <div
          v-for="item in favoritesStore.favorites"
          :key="item.id"
          class="group relative flex h-full"
        >
          <RecipeCard :recipe="item" class="w-full" />

          <button
            type="button"
            class="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-rose-500 shadow-md backdrop-blur-sm transition-all hover:bg-rose-50 hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:scale-100 dark:bg-slate-900/90 dark:hover:bg-slate-800 dark:focus-visible:ring-offset-slate-950"
            title="Удалить из избранного"
            aria-label="Удалить из избранного"
            @click.prevent="handleRemoveFavorite(item.id)"
          >
            <font-awesome-icon icon="trash" class="text-xs" />
          </button>
        </div>
      </div>

      <div
        v-else
        class="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div
          class="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
        >
          <font-awesome-icon icon="bookmark" class="text-2xl" />
        </div>
        <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">В закладках пока пусто</h2>
        <p class="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          Сохраняйте понравившиеся рецепты с помощью кнопки «Сохранить», чтобы не потерять их.
        </p>
        <RouterLink
          :to="{name: RouteName.recipes}"
          class="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
        >
          <font-awesome-icon icon="utensils" />
          <span>Перейти в каталог рецептов</span>
        </RouterLink>
      </div>

      <BasePagination
        v-if="!favoritesStore.isLoading && totalPages > 1"
        :page="currentPage"
        :total-pages="totalPages"
        :total="total"
        :limit="limit"
        @update:page="handlePageChange"
      />
    </div>
  </div>
</template>
