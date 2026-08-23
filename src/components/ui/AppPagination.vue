<script
    setup
    lang="ts"
>
import {computed} from 'vue';

interface Props {
  totalPages: number;
  siblingCount?: number;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  siblingCount: 1,
  disabled: false,
});

const currentPage = defineModel<number>({default: 1});

const paginationRange = computed<(number | string)[]>(() => {
  const totalPageNumbers = props.siblingCount * 2 + 5; // 1 + siblings + dots + current + last

  if (totalPageNumbers >= props.totalPages) {
    return Array.from({length: props.totalPages}, (_, i) => i + 1);
  }

  const leftSiblingIndex = Math.max(currentPage.value - props.siblingCount, 1);
  const rightSiblingIndex = Math.min(currentPage.value + props.siblingCount, props.totalPages);

  const shouldShowLeftDots = leftSiblingIndex > 2;
  const shouldShowRightDots = rightSiblingIndex < props.totalPages - 2;

  const firstPageIndex = 1;
  const lastPageIndex = props.totalPages;

  if (!shouldShowLeftDots && shouldShowRightDots) {
    const leftItemCount = 3 + 2 * props.siblingCount;
    const leftRange = Array.from({length: leftItemCount}, (_, i) => i + 1);
    return [...leftRange, '...', lastPageIndex];
  }

  if (shouldShowLeftDots && !shouldShowRightDots) {
    const rightItemCount = 3 + 2 * props.siblingCount;
    const rightRange = Array.from(
        {length: rightItemCount},
        (_, i) => props.totalPages - rightItemCount + i + 1,
    );
    return [firstPageIndex, '...', ...rightRange];
  }

  if (shouldShowLeftDots && shouldShowRightDots) {
    const middleRange = Array.from(
        {length: rightSiblingIndex - leftSiblingIndex + 1},
        (_, i) => leftSiblingIndex + i,
    );
    return [firstPageIndex, '...', ...middleRange, '...', lastPageIndex];
  }

  return [];
});

const setPage = (page: number) => {
  if (props.disabled || page < 1 || page > props.totalPages || page === currentPage.value) {
    return;
  }
  currentPage.value = page;
};
</script>

<template>
  <nav
      v-if="totalPages > 1"
      class="flex items-center justify-center gap-1 select-none"
      aria-label="Навигация по страницам"
  >
    <!-- Кнопка Назад -->
    <button
        type="button"
        :disabled="currentPage === 1 || disabled"
        class="p-2 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition"
        aria-label="Предыдущая страница"
        @click="setPage(currentPage - 1)"
    >
      <font-awesome-icon
          :icon="['fas', 'chevron-left']"
          class="w-3.5 h-3.5"
      />
    </button>

    <!-- Номера страниц и разделители -->
    <template
        v-for="(page, index) in paginationRange"
        :key="index"
    >
      <span
          v-if="page === '...'"
          class="w-9 h-9 flex items-center justify-center text-gray-400 text-sm"
      >
        &#8230;
      </span>

      <button
          v-else
          type="button"
          :disabled="disabled"
          :class="[
          'w-9 h-9 rounded-xl text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-orange-300',
          currentPage === page
            ? 'bg-orange-600 text-white font-semibold shadow-sm'
            : 'text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed',
        ]"
          @click="setPage(Number(page))"
      >
        {{ page }}
      </button>
    </template>

    <!-- Кнопка Вперед -->
    <button
        type="button"
        :disabled="currentPage === totalPages || disabled"
        class="p-2 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition"
        aria-label="Следующая страница"
        @click="setPage(currentPage + 1)"
    >
      <font-awesome-icon
          :icon="['fas', 'chevron-right']"
          class="w-3.5 h-3.5"
      />
    </button>
  </nav>
</template>