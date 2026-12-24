<script setup lang="ts">
defineProps<{message: string}>();

const emit = defineEmits<{
  (e: 'retry'): void;
}>();
</script>

<template>
  <div
    role="alert"
    class="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4 text-sm dark:border-rose-900/60 dark:bg-rose-950/30 sm:flex-row sm:items-center sm:justify-between"
  >
    <p class="text-rose-700 dark:text-rose-300">{{ message }}</p>
    <button
      type="button"
      class="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-900/40 sm:self-auto"
      @click="emit('retry')"
    >
      Повторить
    </button>
  </div>
</template>
