import {ref, watch, type Ref, onScopeDispose} from 'vue';

/**
 * Создает реактивную задержку (debounce) для переданного ref.
 * Возвращает новый ref, значение которого обновляется с задержкой delay миллисекунд.
 */
export function useDebouncedRef<T>(source: Ref<T>, delay = 400): Ref<T> {
  const debounced = ref(source.value) as Ref<T>;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const stopWatcher = watch(source, (newValue) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      debounced.value = newValue;
    }, delay);
  });

  onScopeDispose(() => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    stopWatcher();
  });

  return debounced;
}

/**
 * Оборачивает функцию в debounce.
 */
export function useDebouncedFn<T extends (...args: any[]) => any>(
  fn: T,
  delay = 400,
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const debouncedFn = (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
    }, delay);
  };

  onScopeDispose(() => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  });

  return debouncedFn;
}
