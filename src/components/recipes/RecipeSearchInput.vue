<script
    setup
    lang="ts"
>
import {ref, watch} from 'vue';
import {useDebouncedRef} from '@/composables/useDebounce';

interface Props {
  modelValue?: string;
  placeholder?: string;
  debounceMs?: number;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  placeholder: 'Поиск по рецептам или ингредиентам...',
  debounceMs: 400,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'search', value: string): void;
}>();

// Локальное мгновенное значение для плавного ввода в инпут
const localQuery = ref(props.modelValue);

// Дебаунс-значение с задержкой
const debouncedQuery = useDebouncedRef(localQuery, props.debounceMs);

// Синхронизация, если значение меняется извне (например, при сбросе фильтров)
watch(
    () => props.modelValue,
    (newVal) => {
      if (newVal !== localQuery.value) {
        localQuery.value = newVal;
      }
    },
);

// Эмитим обновление модели и событие поиска только после задержки debounce
watch(debouncedQuery, (newVal) => {
  emit('update:modelValue', newVal);
  emit('search', newVal);
});

function handleClear() {
  localQuery.value = '';
  emit('update:modelValue', '');
  emit('search', '');
}
</script>

<template>
  <div class="relative w-full">
    <!-- Иконка лупы слева -->
    <div
        class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 dark:text-slate-500"
    >
      <font-awesome-icon
          icon="magnifying-glass"
          class="text-sm"
      />
    </div>

    <!-- Поле ввода -->
    <input
        v-model="localQuery"
        type="text"
        :placeholder="placeholder"
        class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-emerald-500"
    />

    <!-- Кнопка быстрой очистки -->
    <button
        v-if="localQuery"
        type="button"
        class="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        aria-label="Очистить поиск"
        @click="handleClear"
    >
      <font-awesome-icon
          icon="xmark"
          class="text-sm"
      />
    </button>
  </div>
</template>