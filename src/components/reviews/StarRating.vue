<script
    setup
    lang="ts"
>
import {ref} from 'vue';

interface Props {
  modelValue?: number;
  maxStars?: number;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: 0,
  maxStars: 5,
  readonly: false,
  size: 'md',
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void;
}>();

const hoverRating = ref(0);

function handleMouseEnter(star: number) {
  if (!props.readonly) {
    hoverRating.value = star;
  }
}

function handleMouseLeave() {
  if (!props.readonly) {
    hoverRating.value = 0;
  }
}

function handleClick(star: number) {
  if (!props.readonly) {
    emit('update:modelValue', star);
  }
}

const sizeClasses = {
  sm: 'text-sm gap-0.5',
  md: 'text-lg gap-1',
  lg: 'text-2xl gap-1.5',
};
</script>

<template>
  <div
      class="inline-flex items-center"
      :class="[sizeClasses[size], { 'cursor-pointer': !readonly }]"
      @mouseleave="handleMouseLeave"
  >
    <button
        v-for="star in maxStars"
        :key="star"
        type="button"
        :disabled="readonly"
        :aria-label="`Оценка ${star} из ${maxStars}`"
        class="p-0.5 transition-transform duration-150 focus:outline-none focus-visible:scale-125 disabled:cursor-default"
        :class="{ 'hover:scale-125': !readonly }"
        @mouseenter="handleMouseEnter(star)"
        @click="handleClick(star)"
    >
      <font-awesome-icon
          icon="star"
          :class="[
          (hoverRating || modelValue) >= star
            ? 'text-amber-400'
            : 'text-slate-200 dark:text-slate-700',
          'transition-colors',
        ]"
      />
    </button>
  </div>
</template>