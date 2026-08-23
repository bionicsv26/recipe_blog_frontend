<script
    setup
    lang="ts"
>
import {useId} from 'vue';

export interface SelectOption {
  label: string;
  value: string | number;
  disabled?: boolean;
}

interface Props {
  options: SelectOption[];
  label?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  required: false,
});

const model = defineModel<string | number>({default: ''});
const selectId = useId();
</script>

<template>
  <div class="w-full flex flex-col gap-1.5 text-left">
    <label
        v-if="label"
        :for="selectId"
        class="text-sm font-medium text-gray-700 flex items-center justify-between"
    >
      <span>
        {{ label }}
        <span
            v-if="required"
            class="text-orange-600 ml-0.5"
        >*</span>
      </span>
    </label>

    <div class="relative rounded-xl shadow-sm">
      <select
          :id="selectId"
          v-model="model"
          :disabled="disabled"
          :required="required"
          class="block w-full appearance-none rounded-xl border bg-white px-3.5 py-2.5 pr-10 text-sm text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
          :class="[
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
            : 'border-gray-300 focus:border-orange-500 focus:ring-orange-200',
        ]"
      >
        <option
            v-if="placeholder"
            value=""
            disabled
            selected
        >
          {{ placeholder }}
        </option>
        <option
            v-for="opt in options"
            :key="opt.value"
            :value="opt.value"
            :disabled="opt.disabled"
        >
          {{ opt.label }}
        </option>
      </select>

      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400">
        <font-awesome-icon
            :icon="['fas', 'chevron-down']"
            class="w-3 h-3"
        />
      </div>
    </div>

    <p
        v-if="error"
        class="text-xs text-red-600"
    >
      {{ error }}
    </p>
  </div>
</template>