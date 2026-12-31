<script setup lang="ts">
import {computed, nextTick, onMounted, onUnmounted, ref, watch} from 'vue';
import apiClient from '@/api/client';
import {runAction} from '@/api/error-reporting';
import type {Tag} from '@/types/recipe';

const props = withDefaults(
  defineProps<{
    modelValue: string[];
    /** Справочник из родителя. Если не передан — грузится самостоятельно. */
    tags?: Tag[] | null;
    max?: number;
    minLength?: number;
    maxLength?: number;
    popularCount?: number;
  }>(),
  {tags: null, max: 6, minLength: 2, maxLength: 30, popularCount: 8},
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void;
}>();

const fetchedTags = ref<Tag[]>([]);
const query = ref('');
const isOpen = ref(false);
const activeIndex = ref(-1);
const inputRef = ref<HTMLInputElement | null>(null);
const listId = 'tag-picker-listbox';

const catalog = computed(() => props.tags ?? fetchedTags.value);

onMounted(async () => {
  if (props.tags) return;
  const res = await runAction(() => apiClient.get<Tag[]>('/tags', {params: {limit: 200}}), {
    fallback: 'Не удалось загрузить справочник тегов',
    channel: 'silent',
  });
  if (res.ok) fetchedTags.value = res.data.data;
});

const selectedKeys = computed(() => new Set(props.modelValue.map((name) => name.toLowerCase())));

const normalizedQuery = computed(() => query.value.trim().toLowerCase().replace(/^#/, ''));

const unselected = computed(() =>
  catalog.value.filter((tag) => !selectedKeys.value.has(tag.name.toLowerCase())),
);

/**
 * Популярность приходит с /tags/popular: /tags отдаёт первые 200 по алфавиту,
 * и популярный тег за пределами этого среза локальной сортировкой не достать.
 */
const popularCatalog = ref<Tag[]>([]);

async function loadPopular() {
  const res = await runAction(
    () => apiClient.get<Tag[]>('/tags/popular', {params: {limit: props.popularCount * 2}}),
    {fallback: 'Не удалось загрузить популярные теги', channel: 'inline'},
  );
  if (res.ok) popularCatalog.value = res.data.data;
}

const popularTags = computed(() =>
  popularCatalog.value
    .filter((tag) => !selectedKeys.value.has(tag.name.toLowerCase()))
    .slice(0, props.popularCount),
);

/** Поиск по всей таблице, а не по загруженному срезу каталога. */
const searchResults = ref<Tag[]>([]);
const isSearching = ref(false);
let searchTimer: number | undefined;
let searchSeq = 0;

async function runSearch(term: string) {
  const seq = ++searchSeq;
  const res = await runAction(
    () => apiClient.get<Tag[]>('/tags', {params: {search: term, limit: 20}}),
    {fallback: 'Не удалось найти теги', channel: 'inline', loading: isSearching},
  );
  // Ответ устаревшего запроса не должен перетирать более свежий.
  if (seq !== searchSeq) return;
  searchResults.value = res.ok ? res.data.data : [];
}

watch(normalizedQuery, (term) => {
  window.clearTimeout(searchTimer);
  if (!term) {
    searchSeq++;
    searchResults.value = [];
    isSearching.value = false;
    return;
  }
  searchTimer = window.setTimeout(() => void runSearch(term), 250);
});

const searchUnselected = computed(() =>
  searchResults.value.filter((tag) => !selectedKeys.value.has(tag.name.toLowerCase())),
);

const suggestions = computed(() =>
  normalizedQuery.value ? searchUnselected.value.slice(0, 8) : unselected.value.slice(0, 8),
);

const canCreate = computed(() => {
  const value = normalizedQuery.value;
  if (value.length < props.minLength || value.length > props.maxLength) return false;
  if (selectedKeys.value.has(value)) return false;
  // Совпадение может лежать вне загруженного среза — сверяемся и с выдачей поиска.
  if (isSearching.value) return false;
  const exists =
    catalog.value.some((tag) => tag.name.toLowerCase() === value) ||
    searchResults.value.some((tag) => tag.name.toLowerCase() === value);
  return !exists;
});

onMounted(() => void loadPopular());
onUnmounted(() => window.clearTimeout(searchTimer));

const optionCount = computed(() => suggestions.value.length + (canCreate.value ? 1 : 0));
const isAtLimit = computed(() => props.modelValue.length >= props.max);
const showPopular = computed(
  () => !isAtLimit.value && !normalizedQuery.value && popularTags.value.length > 0,
);

function addTag(name: string) {
  if (isAtLimit.value) return;
  const clean = name.trim().replace(/^#/, '');
  if (!clean) return;
  if (selectedKeys.value.has(clean.toLowerCase())) return;
  emit('update:modelValue', [...props.modelValue, clean]);
  query.value = '';
  activeIndex.value = -1;
  void nextTick(() => inputRef.value?.focus());
}

function removeTag(index: number) {
  emit(
    'update:modelValue',
    props.modelValue.filter((_, i) => i !== index),
  );
}

function pick(index: number) {
  if (index < suggestions.value.length) {
    const tag = suggestions.value[index];
    if (tag) addTag(tag.name);
    return;
  }
  if (canCreate.value) addTag(normalizedQuery.value);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    isOpen.value = true;
    activeIndex.value = (activeIndex.value + 1) % Math.max(optionCount.value, 1);
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    activeIndex.value = activeIndex.value <= 0 ? optionCount.value - 1 : activeIndex.value - 1;
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    if (isOpen.value && activeIndex.value >= 0) {
      pick(activeIndex.value);
    } else if (canCreate.value) {
      addTag(normalizedQuery.value);
    }
    return;
  }
  if (event.key === 'Escape') {
    isOpen.value = false;
    activeIndex.value = -1;
    return;
  }
  if (event.key === 'Backspace' && query.value === '' && props.modelValue.length > 0) {
    removeTag(props.modelValue.length - 1);
  }
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div
      class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-emerald-700 dark:focus-within:ring-emerald-950"
    >
      <span
        v-for="(name, index) in modelValue"
        :key="`${name}-${index}`"
        class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 py-1 pl-2.5 pr-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
      >
        #{{ name }}
        <button
          type="button"
          class="flex h-4 w-4 items-center justify-center rounded text-emerald-700 transition-colors hover:bg-emerald-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 motion-reduce:transition-none dark:text-emerald-300 dark:hover:bg-emerald-900"
          :aria-label="`Убрать тег ${name}`"
          @click="removeTag(index)"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" class="h-3 w-3" aria-hidden="true">
            <path
              d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z"
            />
          </svg>
        </button>
      </span>

      <input
        v-if="!isAtLimit"
        ref="inputRef"
        v-model="query"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        :aria-expanded="isOpen"
        :aria-controls="listId"
        :aria-activedescendant="activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined"
        placeholder="Найти или создать тег"
        class="min-w-[10rem] flex-1 bg-transparent px-1.5 py-1 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
        @focus="isOpen = true"
        @input="
          isOpen = true;
          activeIndex = -1;
        "
        @keydown="onKeydown"
        @blur="isOpen = false"
      />
      <span v-else class="px-1.5 py-1 text-xs text-slate-400">Достигнут лимит тегов</span>
    </div>

    <div class="relative">
      <ul
        v-show="isOpen && optionCount > 0"
        :id="listId"
        role="listbox"
        class="absolute z-20 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
      >
        <li
          v-for="(tag, index) in suggestions"
          :id="`${listId}-opt-${index}`"
          :key="tag.id"
          role="option"
          :aria-selected="index === activeIndex"
          class="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm"
          :class="
            index === activeIndex
              ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100'
              : 'text-slate-700 dark:text-slate-200'
          "
          @mousedown.prevent="pick(index)"
          @mouseenter="activeIndex = index"
        >
          <span class="truncate">#{{ tag.name }}</span>
          <span class="shrink-0 text-xs tabular-nums text-slate-400">
            {{ tag._count.recipes }}
          </span>
        </li>

        <li
          v-if="canCreate"
          :id="`${listId}-opt-${suggestions.length}`"
          role="option"
          :aria-selected="activeIndex === suggestions.length"
          class="flex cursor-pointer items-center gap-2 border-t border-slate-100 px-3 py-2 text-sm dark:border-slate-800"
          :class="
            activeIndex === suggestions.length
              ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100'
              : 'text-slate-600 dark:text-slate-300'
          "
          @mousedown.prevent="pick(suggestions.length)"
          @mouseenter="activeIndex = suggestions.length"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" class="h-4 w-4" aria-hidden="true">
            <path
              d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z"
            />
          </svg>
          Создать «{{ normalizedQuery }}»
        </li>
      </ul>
    </div>

    <!-- Популярные теги: быстрый выбор без открытия списка -->
    <div v-if="showPopular" class="flex flex-wrap items-center gap-1.5">
      <span class="mr-0.5 text-xs text-slate-400">Популярные:</span>
      <button
        v-for="tag in popularTags"
        :key="`popular-${tag.id}`"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200"
        @click="addTag(tag.name)"
      >
        #{{ tag.name }}
        <span class="tabular-nums text-slate-400">{{ tag._count.recipes }}</span>
      </button>
    </div>

    <p class="text-xs text-slate-400">
      {{ modelValue.length }} / {{ max }} · Enter — добавить, Backspace — убрать последний
    </p>
  </div>
</template>
