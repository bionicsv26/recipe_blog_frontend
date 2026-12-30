<script setup lang="ts">
import {computed, ref, watch} from 'vue';

const props = withDefaults(
  defineProps<{
    page: number;
    totalPages: number;
    disabled?: boolean;
    total?: number;
    limit?: number;
    showJump?: boolean;
    compact?: boolean;
  }>(),
  {disabled: false, showJump: true, compact: false},
);

const emit = defineEmits<{
  (e: 'update:page', value: number): void;
}>();

const jumpValue = ref('');
const jumpError = ref<string | null>(null);
const jumpId = 'pagination-jump-input';

const pages = computed<(number | 'gap')[]>(() => {
  const total = props.totalPages;
  const current = props.page;

  if (total <= 7) return Array.from({length: total}, (_, i) => i + 1);

  const result: (number | 'gap')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) result.push('gap');
  for (let i = start; i <= end; i++) result.push(i);
  if (end < total - 1) result.push('gap');
  result.push(total);

  return result;
});

const canPrev = computed(() => !props.disabled && props.page > 1);
const canNext = computed(() => !props.disabled && props.page < props.totalPages);

const rangeText = computed(() => {
  if (props.total === undefined || !props.limit) {
    return `Страница ${props.page} из ${props.totalPages}`;
  }
  if (props.total === 0) return 'Ничего не найдено';
  const start = (props.page - 1) * props.limit + 1;
  const end = Math.min(props.page * props.limit, props.total);
  return `${start}–${end} из ${props.total} · стр. ${props.page}/${props.totalPages}`;
});

const showJumpField = computed(() => props.showJump && !props.compact && props.totalPages > 7);

watch(
  () => props.page,
  () => {
    jumpError.value = null;
  },
);

function go(page: number) {
  if (props.disabled || page === props.page) return;
  if (page < 1 || page > props.totalPages) return;
  emit('update:page', page);
}

function submitJump() {
  const raw = jumpValue.value.trim();

  if (raw === '') {
    jumpError.value = 'Введите номер страницы';
    return;
  }

  const parsed = Number(raw);

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > props.totalPages) {
    jumpError.value = `Допустимы страницы с 1 по ${props.totalPages}`;
    return;
  }

  jumpError.value = null;
  jumpValue.value = '';
  go(parsed);
}

const edgeBtn =
  'flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200 dark:focus-visible:ring-offset-slate-950 dark:disabled:hover:border-slate-700 dark:disabled:hover:bg-slate-900';
</script>

<template>
  <nav
    :class="
      compact
        ? 'flex items-center justify-end'
        : 'mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'
    "
    :aria-label="compact ? 'Постраничная навигация, верхняя' : 'Постраничная навигация'"
  >
    <p
      v-if="!compact"
      class="text-xs tabular-nums text-slate-500 dark:text-slate-400"
      aria-live="polite"
    >
      {{ rangeText }}
    </p>

    <div class="flex flex-wrap items-center gap-3">
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          :disabled="!canPrev"
          :class="edgeBtn"
          aria-label="Первая страница"
          title="Первая страница"
          @click="go(1)"
        >
          <span class="flex items-center -space-x-1" aria-hidden="true">
            <font-awesome-icon :icon="['fas', 'chevron-left']" class="text-[10px]" />
            <font-awesome-icon :icon="['fas', 'chevron-left']" class="text-[10px]" />
          </span>
        </button>

        <button
          type="button"
          :disabled="!canPrev"
          :class="edgeBtn"
          aria-label="Предыдущая страница"
          @click="go(page - 1)"
        >
          <font-awesome-icon :icon="['fas', 'chevron-left']" class="text-xs" />
        </button>

        <div class="hidden items-center gap-1.5 sm:flex">
          <template
            v-for="(item, index) in pages"
            :key="typeof item === 'number' ? item : `gap-${index}`"
          >
            <span
              v-if="item === 'gap'"
              class="flex h-9 w-9 items-center justify-center text-xs text-slate-400"
              aria-hidden="true"
            >
              …
            </span>
            <button
              v-else
              type="button"
              :disabled="disabled"
              :aria-current="item === page ? 'page' : undefined"
              :aria-label="`Страница ${item}`"
              class="h-9 min-w-[2.25rem] rounded-xl px-2 text-xs font-semibold tabular-nums shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none dark:focus-visible:ring-offset-slate-950"
              :class="
                item === page
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200'
              "
              @click="go(item)"
            >
              {{ item }}
            </button>
          </template>
        </div>

        <span
          v-if="compact"
          class="px-1 text-xs font-semibold tabular-nums text-slate-500 sm:hidden dark:text-slate-400"
        >
          {{ page }} / {{ totalPages }}
        </span>

        <button
          type="button"
          :disabled="!canNext"
          :class="edgeBtn"
          aria-label="Следующая страница"
          @click="go(page + 1)"
        >
          <font-awesome-icon :icon="['fas', 'chevron-right']" class="text-xs" />
        </button>

        <button
          type="button"
          :disabled="!canNext"
          :class="edgeBtn"
          aria-label="Последняя страница"
          title="Последняя страница"
          @click="go(totalPages)"
        >
          <span class="flex items-center -space-x-1" aria-hidden="true">
            <font-awesome-icon :icon="['fas', 'chevron-right']" class="text-[10px]" />
            <font-awesome-icon :icon="['fas', 'chevron-right']" class="text-[10px]" />
          </span>
        </button>
      </div>

      <form v-if="showJumpField" class="flex items-center gap-1.5" @submit.prevent="submitJump">
        <label :for="jumpId" class="sr-only">Перейти к странице</label>
        <input
          :id="jumpId"
          v-model="jumpValue"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          :disabled="disabled"
          :placeholder="`1–${totalPages}`"
          :aria-invalid="jumpError ? 'true' : undefined"
          :aria-describedby="jumpError ? `${jumpId}-error` : undefined"
          class="h-9 w-20 rounded-xl border bg-white px-2.5 text-center text-xs font-semibold tabular-nums text-slate-700 shadow-sm transition-colors placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50 motion-reduce:transition-none dark:bg-slate-900 dark:text-slate-200 dark:focus-visible:ring-offset-slate-950"
          :class="
            jumpError
              ? 'border-rose-400 dark:border-rose-700'
              : 'border-slate-200 focus:border-emerald-400 dark:border-slate-700'
          "
          @keydown.enter.prevent="submitJump"
        />
        <button
          type="submit"
          :disabled="disabled"
          class="h-9 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none dark:focus-visible:ring-offset-slate-950"
        >
          Перейти
        </button>
      </form>
    </div>

    <p
      v-if="jumpError"
      :id="`${jumpId}-error`"
      role="alert"
      class="text-xs font-medium text-rose-600 sm:basis-full sm:text-right dark:text-rose-400"
    >
      {{ jumpError }}
    </p>
  </nav>
</template>
