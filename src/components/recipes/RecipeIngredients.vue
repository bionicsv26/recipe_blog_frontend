<script
    setup
    lang="ts"
>
import {ref, computed, watch} from 'vue';
import type {Ingredient} from '@/types/recipe';

const props = defineProps<{
  ingredients: Ingredient[];
  baseServings: number;
}>();

// Текущее выбранное количество порций со сбросом при смене рецепта
const currentServings = ref(props.baseServings || 1);

watch(
    () => props.baseServings,
    (newBase) => {
      if (newBase) {
        currentServings.value = newBase;
      }
    },
);

// Сброс отмеченных ингредиентов при переходе на другой рецепт
watch(
    () => props.ingredients,
    () => {
      checkedIngredients.value.clear();
    },
    {deep: true},
);

// Множество выбранных ингредиентов для режима готовки
const checkedIngredients = ref<Set<number>>(new Set());

function incrementServings() {
  if (currentServings.value < 50) currentServings.value++;
}

function decrementServings() {
  if (currentServings.value > 1) currentServings.value--;
}

function toggleIngredient(index: number) {
  if (checkedIngredients.value.has(index)) {
    checkedIngredients.value.delete(index);
  } else {
    checkedIngredients.value.add(index);
  }
}

/**
 * Динамический пересчет веса/количества ингредиента под количество порций
 */
function calculateAmount(baseAmount: number | string): string {
  const numericAmount = Number(baseAmount);
  if (!numericAmount || isNaN(numericAmount)) return '';

  const ratio = currentServings.value / (props.baseServings || 1);
  const calculated = numericAmount * ratio;

  return Number.isInteger(calculated)
      ? calculated.toString()
      : calculated.toFixed(1).replace(/\.0$/, '');
}

const progressPercentage = computed(() => {
  if (!props.ingredients.length) return 0;
  return Math.round((checkedIngredients.value.size / props.ingredients.length) * 100);
});
</script>

<template>
  <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
    <!-- Заголовок и селектор порций -->
    <div class="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Ингредиенты
        </h2>
        <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Отмечайте добавленные продукты в процессе приготовления
        </p>
      </div>

      <!-- Калькулятор порций -->
      <div class="flex items-center gap-3 self-start rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
        <span class="pl-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          Порции:
        </span>
        <div class="flex items-center gap-2">
          <button
              type="button"
              :disabled="currentServings <= 1"
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              aria-label="Уменьшить порции"
              @click="decrementServings"
          >
            <font-awesome-icon
                :icon="['fas', 'minus']"
                class="text-xs"
            />
          </button>

          <span class="w-6 text-center text-sm font-bold text-slate-900 dark:text-slate-100">
            {{ currentServings }}
          </span>

          <button
              type="button"
              :disabled="currentServings >= 50"
              class="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              aria-label="Увеличить порции"
              @click="incrementServings"
          >
            <font-awesome-icon
                :icon="['fas', 'plus']"
                class="text-xs"
            />
          </button>
        </div>
      </div>
    </div>

    <!-- Индикатор прогресса готовности -->
    <div
        v-if="ingredients.length > 0"
        class="my-4"
    >
      <div class="mb-1.5 flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
        <span>Собрано продуктов: {{
            checkedIngredients.size
          }} из {{ ingredients.length }}</span>
        <span>{{ progressPercentage }}%</span>
      </div>
      <div class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
            class="h-full bg-emerald-500 transition-all duration-300"
            :style="{ width: `${progressPercentage}%` }"
        ></div>
      </div>
    </div>

    <!-- Список ингредиентов -->
    <ul class="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
      <li
          v-for="(item, index) in ingredients"
          :key="item.id || index"
          role="button"
          tabindex="0"
          class="group flex cursor-pointer items-center justify-between py-3.5 transition-colors select-none focus:outline-none"
          @click="toggleIngredient(index)"
          @keydown.space.prevent="toggleIngredient(index)"
          @keydown.enter.prevent="toggleIngredient(index)"
      >
        <div class="flex items-center gap-3">
          <!-- Чекбокс -->
          <div
              class="flex h-5 w-5 items-center justify-center rounded-lg border transition-all"
              :class="
              checkedIngredients.has(index)
                ? 'border-emerald-500 bg-emerald-500 text-white'
                : 'border-slate-300 bg-white group-hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-800'
            "
          >
            <font-awesome-icon
                v-if="checkedIngredients.has(index)"
                :icon="['fas', 'check']"
                class="text-[10px]"
            />
          </div>

          <!-- Название ингредиента -->
          <span
              class="text-sm font-medium transition-all"
              :class="
              checkedIngredients.has(index)
                ? 'text-slate-400 line-through dark:text-slate-500'
                : 'text-slate-800 dark:text-slate-200'
            "
          >
            {{ item.name }}
          </span>
        </div>

        <!-- Количество и единица измерения -->
        <div
            class="text-sm font-semibold transition-all"
            :class="
            checkedIngredients.has(index)
              ? 'text-slate-400 line-through dark:text-slate-500'
              : 'text-slate-900 dark:text-slate-100'
          "
        >
          <span>{{ calculateAmount(item.amount) }}</span>
          <span class="ml-1 text-slate-500 dark:text-slate-400">{{
              item.unit
            }}</span>
        </div>
      </li>
    </ul>
  </section>
</template>