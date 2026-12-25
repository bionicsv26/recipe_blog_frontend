<script setup lang="ts">
import {computed, ref, watch} from 'vue';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const props = withDefaults(
  defineProps<{
    src?: string | null;
    name?: string | null;
    size?: AvatarSize;
    shape?: 'circle' | 'square';
    ring?: 0 | 1 | 2;
    tone?: 'slate' | 'orange';
  }>(),
  {src: null, name: null, size: 'md', shape: 'circle', ring: 0, tone: 'slate'},
);

const failed = ref(false);

watch(
  () => props.src,
  () => {
    failed.value = false;
  },
);

const initial = computed(() => props.name?.trim().charAt(0).toUpperCase() || 'U');

const sizeClass = computed(
  () =>
    ({
      xs: 'h-6 w-6 text-[10px] font-semibold',
      sm: 'h-7 w-7 text-[10px] font-bold',
      md: 'h-8 w-8 text-xs font-bold',
      lg: 'h-10 w-10 text-sm font-bold',
      xl: 'h-11 w-11 text-lg font-bold',
      '2xl': 'h-16 w-16 text-xl font-bold',
    })[props.size],
);

const shapeClass = computed(() => (props.shape === 'square' ? 'rounded-2xl' : 'rounded-full'));

const ringClass = computed(() => {
  if (props.ring === 0) return '';
  const width = props.ring === 1 ? 'ring-1' : 'ring-2';
  const color = props.tone === 'orange' ? 'ring-gray-200' : 'ring-slate-200 dark:ring-slate-700';
  return `${width} ${color}`;
});

const fallbackClass = computed(() =>
  props.tone === 'orange'
    ? 'bg-orange-100 text-orange-600'
    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
);

const showImage = computed(() => Boolean(props.src) && !failed.value);
</script>

<template>
  <img
    v-if="showImage"
    :src="props.src ?? undefined"
    :alt="props.name || 'Аватар'"
    :class="[sizeClass, shapeClass, ringClass, 'shrink-0 object-cover']"
    loading="lazy"
    decoding="async"
    @error="failed = true"
  />
  <span
    v-else
    :class="[
      sizeClass,
      shapeClass,
      ringClass,
      fallbackClass,
      'flex shrink-0 select-none items-center justify-center uppercase',
    ]"
    role="img"
    :aria-label="props.name || 'Аватар'"
  >
    {{ initial }}
  </span>
</template>
