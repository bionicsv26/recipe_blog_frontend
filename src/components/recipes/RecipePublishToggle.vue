<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import apiClient from '@/api/client';
import {runAction} from '@/api/error-reporting';

const props = defineProps<{
  recipeId: string;
  isPublished: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:isPublished', value: boolean): void;
}>();

const published = ref(props.isPublished);
const isBusy = ref(false);
const confirmingHide = ref(false);

watch(
  () => props.isPublished,
  (value) => {
    published.value = value;
    confirmingHide.value = false;
  },
);

const statusText = computed(() => {
  if (isBusy.value) return published.value ? 'Скрываем рецепт' : 'Публикуем рецепт';
  return published.value ? 'Рецепт опубликован' : 'Рецепт — черновик';
});

async function setPublished(next: boolean) {
  if (isBusy.value) return;

  isBusy.value = true;

  const res = await runAction(
    () => apiClient.patch(`/recipes/${props.recipeId}`, {isPublished: next}),
    {
      fallback: next ? 'Не удалось опубликовать рецепт' : 'Не удалось скрыть рецепт',
      channel: 'toast',
    },
  );

  isBusy.value = false;
  confirmingHide.value = false;

  if (!res.ok) return;

  published.value = next;
  emit('update:isPublished', next);
}
</script>

<template>
  <div class="inline-flex items-center gap-2">
    <p class="sr-only" role="status" aria-live="polite">{{ statusText }}</p>

    <template v-if="!published">
      <span
        class="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
      >
        <span class="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        Черновик
      </span>

      <button
        type="button"
        :disabled="isBusy"
        class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50 motion-reduce:transition-none dark:focus-visible:ring-offset-slate-900"
        @click="setPublished(true)"
      >
        <font-awesome-icon
          :icon="['fas', isBusy ? 'spinner' : 'paper-plane']"
          :class="isBusy ? 'animate-spin motion-reduce:animate-none' : ''"
        />
        <span>{{ isBusy ? 'Публикуем…' : 'Опубликовать' }}</span>
      </button>
    </template>

    <template v-else-if="!confirmingHide">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-sm transition-colors hover:bg-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 motion-reduce:transition-none dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800 dark:focus-visible:ring-offset-slate-900"
        @click="confirmingHide = true"
      >
        <font-awesome-icon :icon="['fas', 'eye-slash']" />
        <span>Снять с публикации</span>
      </button>
    </template>

    <template v-else>
      <span class="text-xs font-medium text-amber-900 dark:text-amber-200">Скрыть рецепт?</span>
      <button
        type="button"
        :disabled="isBusy"
        class="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-amber-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-50 motion-reduce:transition-none dark:focus-visible:ring-offset-slate-900"
        @click="setPublished(false)"
      >
        {{ isBusy ? 'Скрываем…' : 'Да, скрыть' }}
      </button>
      <button
        type="button"
        :disabled="isBusy"
        class="rounded-xl px-2.5 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 motion-reduce:transition-none dark:text-amber-200 dark:hover:bg-amber-900/40"
        @click="confirmingHide = false"
      >
        Отмена
      </button>
    </template>
  </div>
</template>
