<script setup lang="ts">
import {computed} from 'vue';

type TriState = 'all' | 'with' | 'without';

const props = withDefaults(
  defineProps<{
    minRating?: number | null;
    maxRating?: number | null;
    photos?: TriState;
    text?: TriState;
    disabled?: boolean;
  }>(),
  {minRating: null, maxRating: null, photos: 'all', text: 'all', disabled: false},
);

const emit = defineEmits<{
  (e: 'update:minRating', value: number | null): void;
  (e: 'update:maxRating', value: number | null): void;
  (e: 'update:photos', value: TriState): void;
  (e: 'update:text', value: TriState): void;
  (e: 'reset'): void;
}>();

const ratingOptions = [
  {key: 'low', label: 'Низкие 1–2', min: 1, max: 2, priority: true},
  {key: 'r1', label: '1', min: 1, max: 1, priority: false},
  {key: 'r2', label: '2', min: 2, max: 2, priority: false},
  {key: 'r3', label: '3', min: 3, max: 3, priority: false},
  {key: 'r4', label: '4', min: 4, max: 4, priority: false},
  {key: 'r5', label: '5', min: 5, max: 5, priority: false},
] as const;

const photosOptions = [
  {value: 'all', label: 'Все'},
  {value: 'with', label: 'С фото'},
  {value: 'without', label: 'Без фото'},
] as const;

const textOptions = [
  {value: 'all', label: 'Все'},
  {value: 'with', label: 'С текстом'},
  {value: 'without', label: 'Только оценка'},
] as const;

const isAllRatings = computed(() => props.minRating === null && props.maxRating === null);

const activeCount = computed(
  () =>
    (isAllRatings.value ? 0 : 1) +
    (props.photos !== 'all' ? 1 : 0) +
    (props.text !== 'all' ? 1 : 0),
);

function pickRating(min: number | null, max: number | null) {
  emit('update:minRating', min);
  emit('update:maxRating', max);
}

function isActive(option: {min: number; max: number}): boolean {
  return props.minRating === option.min && props.maxRating === option.max;
}

const chipBase =
  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none dark:focus-visible:ring-offset-slate-900';
const chipIdle =
  'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100';
</script>

<template>
  <div
    class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40"
  >
    <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
      <!-- Оценка: очередь модерации разбирают снизу -->
      <div class="flex flex-col gap-1.5">
        <span
          class="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
        >
          Оценка
        </span>
        <div
          class="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
        >
          <button
            type="button"
            :disabled="disabled"
            :class="[
              chipBase,
              isAllRatings
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
                : chipIdle,
            ]"
            :aria-pressed="isAllRatings"
            @click="pickRating(null, null)"
          >
            Все
          </button>

          <button
            v-for="option in ratingOptions"
            :key="option.key"
            type="button"
            :disabled="disabled"
            :aria-pressed="isActive(option)"
            :class="[
              chipBase,
              isActive(option)
                ? option.priority
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-white text-orange-700 shadow-sm dark:bg-slate-700 dark:text-orange-300'
                : option.priority
                  ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
                  : chipIdle,
            ]"
            @click="pickRating(option.min, option.max)"
          >
            <span>{{ option.label }}</span>
            <font-awesome-icon
              v-if="!option.priority"
              :icon="['fas', 'star']"
              class="text-[9px]"
              :class="isActive(option) ? '' : 'text-amber-400'"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <!-- Фото -->
      <div class="flex flex-col gap-1.5">
        <span
          class="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
        >
          Изображения
        </span>
        <div class="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            v-for="option in photosOptions"
            :key="option.value"
            type="button"
            :disabled="disabled"
            :aria-pressed="photos === option.value"
            :class="[
              chipBase,
              photos === option.value
                ? 'bg-white text-orange-700 shadow-sm dark:bg-slate-700 dark:text-orange-300'
                : chipIdle,
            ]"
            @click="emit('update:photos', option.value)"
          >
            {{ option.label }}
          </button>
        </div>
      </div>

      <!-- Текст -->
      <div class="flex flex-col gap-1.5">
        <span
          class="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
        >
          Комментарий
        </span>
        <div class="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            v-for="option in textOptions"
            :key="option.value"
            type="button"
            :disabled="disabled"
            :aria-pressed="text === option.value"
            :class="[
              chipBase,
              text === option.value
                ? 'bg-white text-orange-700 shadow-sm dark:bg-slate-700 dark:text-orange-300'
                : chipIdle,
            ]"
            @click="emit('update:text', option.value)"
          >
            {{ option.label }}
          </button>
        </div>
      </div>

      <button
        type="button"
        :disabled="disabled || activeCount === 0"
        class="mt-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 dark:focus-visible:ring-offset-slate-950"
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
  </div>
</template>
