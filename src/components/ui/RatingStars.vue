<script
    setup
    lang="ts"
>
import {computed, ref} from 'vue';

interface Props {
  max?: number;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
  reviewsCount?: number;
}

const props = withDefaults(defineProps<Props>(), {
  max: 5,
  readonly: true,
  size: 'md',
  showValue: false,
});

const model = defineModel<number>({default: 0});
const hoverValue = ref<number | null>(null);

const activeRating = computed(() => hoverValue.value ?? model.value);

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return {star: 'w-3.5 h-3.5', text: 'text-xs'};
    case 'lg':
      return {star: 'w-6 h-6', text: 'text-base'};
    case 'md':
    default:
      return {star: 'w-4 h-4', text: 'text-sm'};
  }
});

const handleMouseEnter = (index: number) => {
  if (!props.readonly) {
    hoverValue.value = index;
  }
};

const handleMouseLeave = () => {
  if (!props.readonly) {
    hoverValue.value = null;
  }
};

const handleClick = (index: number) => {
  if (!props.readonly) {
    model.value = index;
  }
};

const getFillPercentage = (starIndex: number): number => {
  const rating = activeRating.value;
  if (rating >= starIndex) return 100;
  if (rating < starIndex - 1) return 0;
  return Math.round((rating - (starIndex - 1)) * 100);
};
</script>

<template>
  <div
      class="inline-flex items-center gap-1.5 select-none"
      @mouseleave="handleMouseLeave"
  >
    <div class="flex items-center gap-0.5">
      <button
          v-for="star in max"
          :key="star"
          type="button"
          :disabled="readonly"
          :class="[
          'relative p-0.5 transition-transform focus:outline-none',
          readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'
        ]"
          @mouseenter="handleMouseEnter(star)"
          @click="handleClick(star)"
      >
        <!-- Фоновая серая звезда -->
        <svg
            :class="[sizeClasses.star, 'text-gray-200 fill-current block']"
            viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>

        <!-- Заполненная звезда с маской процентов (span вместо div) -->
        <span
            class="absolute inset-0 p-0.5 overflow-hidden text-amber-400 block pointer-events-none"
            :style="{ width: `${getFillPercentage(star)}%` }"
        >
          <svg
              :class="[sizeClasses.star, 'fill-current block']"
              viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </span>
      </button>
    </div>

    <!-- Числовое значение рейтинга -->
    <span
        v-if="showValue"
        :class="['font-semibold text-gray-800 ml-0.5', sizeClasses.text]"
    >
      {{ Number(model).toFixed(1) }}
    </span>

    <!-- Количество отзывов -->
    <span
        v-if="reviewsCount !== undefined"
        :class="['text-gray-400', sizeClasses.text]"
    >
      ({{ reviewsCount }})
    </span>
  </div>
</template>