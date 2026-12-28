<script setup lang="ts">
import {computed} from 'vue';

const props = withDefaults(
  defineProps<{
    page: number;
    totalPages: number;
    disabled?: boolean;
  }>(),
  {disabled: false},
);

const emit = defineEmits<{
  (e: 'update:page', value: number): void;
}>();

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

function go(page: number) {
  if (props.disabled || page === props.page) return;
  if (page < 1 || page > props.totalPages) return;
  emit('update:page', page);
}
</script>

<template>
  <nav
    class="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-between"
    aria-label="Постраничная навигация"
  >
    <p class="text-xs text-slate-500 dark:text-slate-400">
      Страница <span class="font-semibold text-slate-700 dark:text-slate-200">{{ page }}</span> из
      {{ totalPages }}
    </p>

    <div class="flex items-center gap-1.5">
      <button
        type="button"
        :disabled="!canPrev"
        class="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200 dark:focus-visible:ring-offset-slate-950 dark:disabled:hover:border-slate-700 dark:disabled:hover:bg-slate-900"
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
            class="h-9 min-w-9 rounded-xl px-2 text-xs font-semibold tabular-nums shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none dark:focus-visible:ring-offset-slate-950"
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

      <button
        type="button"
        :disabled="!canNext"
        class="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200 dark:focus-visible:ring-offset-slate-950 dark:disabled:hover:border-slate-700 dark:disabled:hover:bg-slate-900"
        aria-label="Следующая страница"
        @click="go(page + 1)"
      >
        <font-awesome-icon :icon="['fas', 'chevron-right']" class="text-xs" />
      </button>
    </div>
  </nav>
</template>
