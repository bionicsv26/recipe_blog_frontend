<script
    setup
    lang="ts"
>
import {computed} from 'vue';

interface Props {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  disabled: false,
  loading: false,
  fullWidth: false,
});

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'secondary':
      return 'bg-gray-100 text-gray-800 hover:bg-gray-200 focus-visible:ring-gray-300 border border-transparent';
    case 'outline':
      return 'bg-transparent text-gray-700 hover:bg-gray-50 border border-gray-300 focus-visible:ring-gray-200';
    case 'danger':
      return 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-300 border border-transparent';
    case 'ghost':
      return 'bg-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-transparent';
    case 'primary':
    default:
      return 'bg-orange-600 text-white hover:bg-orange-700 focus-visible:ring-orange-300 border border-transparent';
  }
});

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'px-3 py-1.5 text-xs font-medium rounded-lg gap-1.5';
    case 'lg':
      return 'px-6 py-3 text-base font-semibold rounded-xl gap-2.5';
    case 'md':
    default:
      return 'px-4 py-2.5 text-sm font-medium rounded-xl gap-2';
  }
});
</script>

<template>
  <button
      :type="type"
      :disabled="disabled || loading"
      class="inline-flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none"
      :class="[
      variantClasses,
      sizeClasses,
      fullWidth ? 'w-full' : '',
    ]"
  >
    <!-- Спиннер загрузки -->
    <svg
        v-if="loading"
        class="animate-spin -ml-0.5 h-4 w-4 text-current"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
    >
      <circle
          class="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          stroke-width="4"
      />
      <path
          class="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>

    <slot name="icon-left" />
    <slot />
    <slot name="icon-right" />
  </button>
</template>