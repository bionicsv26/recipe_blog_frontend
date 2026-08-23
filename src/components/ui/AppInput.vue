<script
    setup
    lang="ts"
>
import {useId} from 'vue';

interface Props {
  label?: string;
  type?: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  autocomplete?: string;
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  disabled: false,
  required: false,
});

const model = defineModel<string | number>({default: ''});
const inputId = useId();
</script>

<template>
  <div class="w-full flex flex-col gap-1.5 text-left">
    <!-- Лейбл -->
    <label
        v-if="label"
        :for="inputId"
        class="text-sm font-medium text-gray-700 flex items-center justify-between"
    >
      <span>
        {{ label }}
        <span
            v-if="required"
            class="text-orange-600 ml-0.5"
        >*</span>
      </span>
      <slot name="label-extra" />
    </label>

    <!-- Обертка инпута с иконками -->
    <div class="relative rounded-xl shadow-sm">
      <div
          v-if="$slots['icon-left']"
          class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400"
      >
        <slot name="icon-left" />
      </div>

      <input
          :id="inputId"
          v-model="model"
          :type="type"
          :placeholder="placeholder"
          :disabled="disabled"
          :required="required"
          :autocomplete="autocomplete"
          class="block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
          :class="[
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
            : 'border-gray-300 focus:border-orange-500 focus:ring-orange-200',
          $slots['icon-left'] ? 'pl-10' : '',
          $slots['icon-right'] ? 'pr-10' : '',
        ]"
      />

      <div
          v-if="$slots['icon-right']"
          class="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400"
      >
        <slot name="icon-right" />
      </div>
    </div>

    <!-- Текст ошибки или подсказка -->
    <p
        v-if="error"
        class="text-xs text-red-600 transition-all"
    >
      {{ error }}
    </p>
    <p
        v-else-if="hint"
        class="text-xs text-gray-500"
    >
      {{ hint }}
    </p>
  </div>
</template>