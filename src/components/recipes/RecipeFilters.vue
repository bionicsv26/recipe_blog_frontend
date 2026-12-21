<script setup lang="ts">
import {computed} from 'vue';
import {useRecipesStore} from '@/stores/recipes.store';
import type {RecipeDifficulty, RecipeQueryParams} from '@/types/recipe';
import {useRouter} from 'vue-router';
import {buildCatalogQuery, type CatalogFilters} from '@/utils/catalog-query';

const store = useRecipesStore();
const router = useRouter();

// Любая смена фильтра сбрасывает страницу на первую. Запрос не зовём:
// его сделает watch на route.query в RecipesPage.
function patchQuery(patch: Partial<CatalogFilters>) {
  void router.replace({query: buildCatalogQuery({...store.filters, ...patch}, 1)});
}

const difficultyOptions: {label: string; value: RecipeDifficulty | ''}[] = [
  {label: 'Все', value: ''},
  {label: 'Легко', value: 'EASY'},
  {label: 'Средне', value: 'MEDIUM'},
  {label: 'Сложно', value: 'HARD'},
];

const timeOptions: {label: string; value: number | null}[] = [
  {label: 'Любое', value: null},
  {label: 'до 15 мин', value: 15},
  {label: 'до 30 мин', value: 30},
  {label: 'до 45 мин', value: 45},
  {label: 'до 60 мин', value: 60},
];

const sortOptions = [
  {label: 'Сначала новые', sortBy: 'createdAt', sortOrder: 'desc'},
  {label: 'Популярные (просмотры)', sortBy: 'popular', sortOrder: 'desc'},
  {label: 'Высокий рейтинг', sortBy: 'rating', sortOrder: 'desc'},
  {label: 'Быстрые в приготовлении', sortBy: 'cookTime', sortOrder: 'asc'},
] as const;

const currentSortValue = computed({
  get: () => `${store.filters.sortBy}:${store.filters.sortOrder}`,
  set: (val: string) => {
    const [sortBy, sortOrder] = val.split(':') as [
      NonNullable<RecipeQueryParams['sortBy']>,
      NonNullable<RecipeQueryParams['sortOrder']>,
    ];
    patchQuery({sortBy, sortOrder});
  },
});

function handleCategorySelect(slug: string) {
  patchQuery({categorySlug: store.filters.categorySlug === slug ? '' : slug});
}

function handleTagToggle(slug: string) {
  const next = [...store.filters.tagSlugs];
  const index = next.indexOf(slug);
  if (index > -1) next.splice(index, 1);
  else next.push(slug);
  patchQuery({tagSlugs: next});
}

function handleDifficultySelect(diff: RecipeDifficulty | '') {
  patchQuery({difficulty: diff});
}

function handleTimeSelect(time: number | null) {
  patchQuery({maxTime: time});
}

function handleReset() {
  void router.replace({query: {}});
}
</script>

<template>
  <aside
    class="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
  >
    <!-- Шапка фильтров с кнопкой сброса -->
    <div
      class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800"
    >
      <div class="flex items-center gap-2">
        <font-awesome-icon icon="sliders" class="text-slate-400 dark:text-slate-500" />
        <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Фильтры</h2>
      </div>

      <button
        v-if="store.hasActiveFilters"
        type="button"
        class="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 transition-colors hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
        @click="handleReset"
      >
        <font-awesome-icon icon="rotate-left" />
        <span>Сбросить</span>
      </button>
    </div>

    <!-- 1. Сортировка -->
    <div class="flex flex-col gap-2">
      <label
        class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
      >
        Сортировка
      </label>
      <select
        v-model="currentSortValue"
        class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        <option
          v-for="opt in sortOptions"
          :key="`${opt.sortBy}:${opt.sortOrder}`"
          :value="`${opt.sortBy}:${opt.sortOrder}`"
        >
          {{ opt.label }}
        </option>
      </select>
    </div>

    <!-- 2. Категории -->
    <div v-if="store.categories.length > 0" class="flex flex-col gap-2.5">
      <label
        class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
      >
        Категория
      </label>
      <div class="flex flex-wrap gap-1.5">
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
          :class="
            store.filters.categorySlug === ''
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          "
          @click="handleCategorySelect('')"
        >
          Все
        </button>
        <button
          v-for="cat in store.categories"
          :key="cat.id"
          type="button"
          class="rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
          :class="
            store.filters.categorySlug === cat.slug
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          "
          @click="handleCategorySelect(cat.slug)"
        >
          {{ cat.name }}
        </button>
      </div>
    </div>

    <!-- 3. Сложность приготовления -->
    <div class="flex flex-col gap-2.5">
      <label
        class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
      >
        Сложность
      </label>
      <div class="grid grid-cols-4 gap-1.5">
        <button
          v-for="diff in difficultyOptions"
          :key="diff.value"
          type="button"
          class="rounded-lg py-1.5 text-center text-xs font-medium transition-all"
          :class="
            store.filters.difficulty === diff.value
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          "
          @click="handleDifficultySelect(diff.value)"
        >
          {{ diff.label }}
        </button>
      </div>
    </div>

    <!-- 4. Время готовки -->
    <div class="flex flex-col gap-2.5">
      <label
        class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
      >
        Время приготовления
      </label>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="time in timeOptions"
          :key="String(time.value)"
          type="button"
          class="rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all"
          :class="
            store.filters.maxTime === time.value
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          "
          @click="handleTimeSelect(time.value)"
        >
          {{ time.label }}
        </button>
      </div>
    </div>

    <!-- 5. Теги -->
    <div v-if="store.tags.length > 0" class="flex flex-col gap-2.5">
      <label
        class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
      >
        Теги
      </label>
      <p
        v-if="store.filters.tagSlugs.length > 1"
        class="text-[11px] text-slate-500 dark:text-slate-400"
      >
        Показаны рецепты со всеми выбранными тегами
      </p>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="tag in store.tags"
          :key="tag.id"
          type="button"
          class="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-all"
          :class="
            store.filters.tagSlugs.includes(tag.slug)
              ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          "
          @click="handleTagToggle(tag.slug)"
        >
          <span>#{{ tag.name }}</span>
        </button>
      </div>
    </div>
  </aside>
</template>
