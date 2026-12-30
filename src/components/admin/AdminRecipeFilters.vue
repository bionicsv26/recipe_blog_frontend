<script setup lang="ts">
import {tzLabel} from '@/utils/timezone';
import {computed, onMounted, onUnmounted, ref, watch} from 'vue';

export interface AdminAuthorOption {
  id: string;
  username: string;
  recipesCount?: number;
}

const props = withDefaults(
  defineProps<{
    authors: AdminAuthorOption[];
    authorId?: string | null;
    createdFrom?: string;
    createdTo?: string;
    disabled?: boolean;
  }>(),
  {authorId: null, createdFrom: '', createdTo: '', disabled: false},
);

const emit = defineEmits<{
  (e: 'update:authorId', value: string | null): void;
  (e: 'update:createdFrom', value: string): void;
  (e: 'update:createdTo', value: string): void;
  (e: 'reset'): void;
}>();

const root = ref<HTMLElement | null>(null);
const isOpen = ref(false);
const query = ref('');
const activeIndex = ref(0);
const listId = 'admin-author-listbox';

// toISOString сдвигает дату на таймзону — форматируем локальные части вручную.
function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const today = computed(() => toISODate(new Date()));

const selectedAuthor = computed(() => props.authors.find((a) => a.id === props.authorId) ?? null);

const filtered = computed(() => {
  const term = query.value.trim().toLowerCase();
  if (!term) return props.authors;
  return props.authors.filter((a) => a.username.toLowerCase().includes(term));
});

const zoneLabel = computed(() => tzLabel());

watch(filtered, () => {
  activeIndex.value = 0;
});

const activeCount = computed(
  () => (props.authorId ? 1 : 0) + (props.createdFrom ? 1 : 0) + (props.createdTo ? 1 : 0),
);

const rangeError = computed(() => {
  if (!props.createdFrom || !props.createdTo) return null;
  return props.createdFrom > props.createdTo ? 'Начало диапазона позже его конца' : null;
});

const presets = [
  {key: 'today', label: 'Сегодня', days: 0},
  {key: 'week', label: '7 дней', days: 6},
  {key: 'month', label: '30 дней', days: 29},
] as const;

const activePreset = computed(() => {
  if (!props.createdFrom || props.createdTo !== today.value) return null;
  for (const preset of presets) {
    const start = new Date();
    start.setDate(start.getDate() - preset.days);
    if (toISODate(start) === props.createdFrom) return preset.key;
  }
  return null;
});

function applyPreset(days: number) {
  const start = new Date();
  start.setDate(start.getDate() - days);
  emit('update:createdFrom', toISODate(start));
  emit('update:createdTo', today.value);
}

function pickAuthor(id: string | null) {
  emit('update:authorId', id);
  isOpen.value = false;
  query.value = '';
}

function onFromChange(value: string) {
  emit('update:createdFrom', value);
  // Диапазон не должен оставаться перевёрнутым после правки начала.
  if (value && props.createdTo && value > props.createdTo) {
    emit('update:createdTo', value);
  }
}

function onToChange(value: string) {
  emit('update:createdTo', value);
  if (value && props.createdFrom && value < props.createdFrom) {
    emit('update:createdFrom', value);
  }
}

function onKeydown(event: KeyboardEvent) {
  if (!isOpen.value) {
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
      isOpen.value = true;
      event.preventDefault();
    }
    return;
  }

  if (event.key === 'Escape') {
    isOpen.value = false;
    event.preventDefault();
    return;
  }

  if (event.key === 'ArrowDown') {
    activeIndex.value = Math.min(activeIndex.value + 1, filtered.value.length - 1);
    event.preventDefault();
    return;
  }

  if (event.key === 'ArrowUp') {
    activeIndex.value = Math.max(activeIndex.value - 1, 0);
    event.preventDefault();
    return;
  }

  if (event.key === 'Enter') {
    const option = filtered.value[activeIndex.value];
    if (option) pickAuthor(option.id);
    event.preventDefault();
  }
}

function onDocumentClick(event: MouseEvent) {
  if (!root.value) return;
  if (!root.value.contains(event.target as Node)) {
    isOpen.value = false;
    query.value = '';
  }
}

onMounted(() => document.addEventListener('mousedown', onDocumentClick));
onUnmounted(() => document.removeEventListener('mousedown', onDocumentClick));
</script>

<template>
  <div
    ref="root"
    class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40"
  >
    <div class="flex flex-wrap items-end gap-3">
      <!-- Автор: поиск по имени, клавиатурная навигация -->
      <div class="relative min-w-56 flex-1">
        <label
          for="admin-author-trigger"
          class="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
        >
          Автор
        </label>

        <button
          id="admin-author-trigger"
          type="button"
          role="combobox"
          :aria-expanded="isOpen"
          :aria-controls="listId"
          aria-haspopup="listbox"
          :disabled="disabled"
          class="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 shadow-sm transition-colors hover:border-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-800 dark:focus-visible:ring-offset-slate-950"
          @click="isOpen = !isOpen"
          @keydown="onKeydown"
        >
          <font-awesome-icon
            :icon="['fas', 'user-pen']"
            class="text-slate-400"
            aria-hidden="true"
          />
          <span class="flex-1 truncate">
            {{ selectedAuthor ? selectedAuthor.username : 'Все авторы' }}
          </span>
          <span
            v-if="selectedAuthor?.recipesCount !== undefined"
            class="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            {{ selectedAuthor.recipesCount }}
          </span>
          <font-awesome-icon
            :icon="['fas', 'chevron-down']"
            class="text-[10px] text-slate-400 transition-transform motion-reduce:transition-none"
            :class="isOpen ? 'rotate-180' : ''"
            aria-hidden="true"
          />
        </button>

        <div
          v-if="isOpen"
          class="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <div class="border-b border-slate-100 p-2 dark:border-slate-800">
            <input
              v-model="query"
              type="text"
              placeholder="Поиск автора…"
              class="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              @keydown="onKeydown"
            />
          </div>

          <ul
            :id="listId"
            role="listbox"
            class="max-h-60 overflow-y-auto py-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar]:w-2 hover:[&::-webkit-scrollbar-thumb]:bg-emerald-400 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 dark:[&::-webkit-scrollbar-track]:bg-slate-800"
          >
            <li role="option" :aria-selected="!authorId">
              <button
                type="button"
                class="flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                :class="
                  !authorId
                    ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-300'
                "
                @click="pickAuthor(null)"
              >
                <font-awesome-icon :icon="['fas', 'users']" class="text-slate-400" />
                Все авторы
              </button>
            </li>

            <li
              v-for="(author, index) in filtered"
              :key="author.id"
              role="option"
              :aria-selected="author.id === authorId"
            >
              <button
                type="button"
                class="flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors"
                :class="[
                  author.id === authorId
                    ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-300',
                  index === activeIndex
                    ? 'bg-emerald-50 dark:bg-emerald-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800',
                ]"
                @click="pickAuthor(author.id)"
                @mouseenter="activeIndex = index"
              >
                <span class="flex-1 truncate">{{ author.username }}</span>
                <span
                  v-if="author.recipesCount !== undefined"
                  class="tabular-nums text-[10px] text-slate-400"
                >
                  {{ author.recipesCount }}
                </span>
                <font-awesome-icon
                  v-if="author.id === authorId"
                  :icon="['fas', 'check']"
                  class="text-[10px] text-emerald-600"
                />
              </button>
            </li>

            <li v-if="filtered.length === 0" class="px-3 py-4 text-center text-xs text-slate-400">
              Ничего не найдено
            </li>
          </ul>
        </div>
      </div>

      <!-- Дата создания: диапазон с пресетами -->
      <div class="flex flex-wrap items-end gap-2">
        <div>
          <label
            for="admin-created-from"
            class="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
          >
            Создан с
          </label>
          <input
            id="admin-created-from"
            type="date"
            :value="createdFrom"
            :max="createdTo || today"
            :disabled="disabled"
            class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition-colors focus:border-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus-visible:ring-offset-slate-950"
            @change="onFromChange(($event.target as HTMLInputElement).value)"
          />
        </div>

        <div>
          <label
            for="admin-created-to"
            class="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
          >
            по
          </label>
          <input
            id="admin-created-to"
            type="date"
            :value="createdTo"
            :min="createdFrom || undefined"
            :max="today"
            :disabled="disabled"
            class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition-colors focus:border-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus-visible:ring-offset-slate-950"
            @change="onToChange(($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            v-for="preset in presets"
            :key="preset.key"
            type="button"
            :disabled="disabled"
            class="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-50 motion-reduce:transition-none"
            :class="
              activePreset === preset.key
                ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            "
            @click="applyPreset(preset.days)"
          >
            {{ preset.label }}
          </button>
        </div>
      </div>

      <button
        type="button"
        :disabled="disabled || activeCount === 0"
        class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 dark:focus-visible:ring-offset-slate-950"
        @click="emit('reset')"
      >
        <font-awesome-icon :icon="['fas', 'rotate-left']" />
        Сбросить
        <span
          v-if="activeCount > 0"
          class="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {{ activeCount }}
        </span>
      </button>
    </div>

    <p class="text-[11px] text-slate-400 dark:text-slate-500">
      Даты трактуются в вашем часовом поясе ({{ zoneLabel }}).
    </p>

    <p v-if="rangeError" class="text-xs font-medium text-rose-600 dark:text-rose-400">
      {{ rangeError }}
    </p>
  </div>
</template>
