<script setup lang="ts">
const MAIN_ID = 'main-content';

function skip(): void {
  const main = document.querySelector('main');
  if (!main) return;
  if (!main.id) main.id = MAIN_ID;
  if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
  main.style.outline = 'none';
  main.focus();
  main.scrollIntoView({block: 'start'});
}
</script>

<template>
  <a
    :href="`#${MAIN_ID}`"
    class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:inline-flex focus:items-center focus:gap-2 focus:rounded-xl focus:bg-emerald-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-300"
    @click.prevent="skip"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      class="h-4 w-4"
      aria-hidden="true"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3"
      />
    </svg>
    Перейти к основному содержимому
  </a>
</template>
