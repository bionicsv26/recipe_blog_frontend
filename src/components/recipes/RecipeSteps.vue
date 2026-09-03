<script
    setup
    lang="ts"
>
import {ref, computed, watch} from 'vue';
import type {RecipeStep} from '@/types/recipe';

const props = defineProps<{
  steps: RecipeStep[];
}>();

// Отслеживание выполненных шагов приготовления по stepNumber
const completedSteps = ref<Set<number>>(new Set());

// Хранилище ошибок загрузки изображений по stepNumber
const imageErrors = ref<Record<number, boolean>>({});

// Сброс состояния при переключении на другой рецепт
watch(
    () => props.steps,
    () => {
      completedSteps.value.clear();
      imageErrors.value = {};
    },
    {deep: true},
);

function toggleStep(stepNumber: number) {
  if (completedSteps.value.has(stepNumber)) {
    completedSteps.value.delete(stepNumber);
  } else {
    completedSteps.value.add(stepNumber);
  }
}

function handleImageError(stepNumber: number) {
  imageErrors.value[stepNumber] = true;
}

const sortedSteps = computed(() => {
  return [...props.steps].sort((a, b) => a.stepNumber - b.stepNumber);
});

const progressPercentage = computed(() => {
  if (!props.steps.length) return 0;
  return Math.round((completedSteps.value.size / props.steps.length) * 100);
});

const isAllCompleted = computed(() => {
  return props.steps.length > 0 && completedSteps.value.size === props.steps.length;
});
</script>

<template>
  <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
    <!-- Заголовок и прогресс готовки -->
    <div class="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Пошаговый процесс
        </h2>
        <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Всего этапов: {{ steps.length }}
        </p>
      </div>

      <!-- Прогресс приготовления -->
      <div class="flex items-center gap-3">
        <div class="text-right">
          <div class="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Выполнено {{ completedSteps.size }} из {{ steps.length }}
          </div>
          <div class="text-[11px] text-slate-400 dark:text-slate-500">
            {{ progressPercentage }}% готово
          </div>
        </div>
        <div class="h-2 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
              class="h-full bg-emerald-500 transition-all duration-300"
              :style="{ width: `${progressPercentage}%` }"
          ></div>
        </div>
      </div>
    </div>

    <!-- Список шагов -->
    <div
        v-if="sortedSteps.length > 0"
        class="mt-8 flex flex-col gap-8"
    >
      <article
          v-for="step in sortedSteps"
          :key="step.id || step.stepNumber"
          class="relative flex flex-col gap-5 rounded-2xl border p-5 transition-all sm:flex-row sm:gap-6"
          :class="
          completedSteps.has(step.stepNumber)
            ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-950 dark:bg-emerald-950/10'
            : 'border-slate-100 bg-slate-50/50 hover:border-slate-200 dark:border-slate-800 dark:bg-slate-800/30 dark:hover:border-slate-700'
        "
      >
        <!-- Левый блок: Номер шага и кнопка завершения -->
        <div class="flex items-start justify-between gap-3 sm:flex-col sm:items-center sm:justify-start">
          <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold shadow-sm transition-colors"
              :class="
              completedSteps.has(step.stepNumber)
                ? 'bg-emerald-500 text-white'
                : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            "
          >
            {{ step.stepNumber }}
          </div>

          <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors sm:mt-2"
              :class="
              completedSteps.has(step.stepNumber)
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            "
              @click="toggleStep(step.stepNumber)"
          >
            <font-awesome-icon
                :icon="completedSteps.has(step.stepNumber) ? ['fas', 'check'] : ['fas', 'circle-check']"
                class="text-xs"
            />
            <span>{{
                completedSteps.has(step.stepNumber) ? 'Сделано' : 'Отметить'
              }}</span>
          </button>
        </div>

        <!-- Центральный блок: Описание и фото шага -->
        <div class="flex flex-1 flex-col justify-between gap-4">
          <p
              class="whitespace-pre-line text-sm leading-relaxed text-slate-800 sm:text-base dark:text-slate-200"
              :class="{ 'text-slate-400 line-through dark:text-slate-500': completedSteps.has(step.stepNumber) }"
          >
            {{ step.description }}
          </p>

          <!-- Фото этапа (если прикреплено) -->
          <div
              v-if="step.imageUrl && !imageErrors[step.stepNumber]"
              class="relative aspect-[16/9] max-w-md overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800"
          >
            <img
                :src="step.imageUrl"
                :alt="`Иллюстрация к шагу ${step.stepNumber}`"
                loading="lazy"
                class="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                @error="handleImageError(step.stepNumber)"
            />
          </div>
        </div>
      </article>

      <!-- Поздравление при завершении всех шагов -->
      <div
          v-if="isAllCompleted"
          class="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/40"
      >
        <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-xl text-white">
          <font-awesome-icon :icon="['fas', 'award']" />
        </div>
        <div>
          <h4 class="text-sm font-bold text-emerald-900 dark:text-emerald-100">
            Блюдо готово!
          </h4>
          <p class="mt-0.5 text-xs text-emerald-700 dark:text-emerald-300">
            Все шаги успешно пройдены. Приятного аппетита! Не забудьте оставить
            отзыв ниже.
          </p>
        </div>
      </div>
    </div>

    <div
        v-else
        class="py-8 text-center text-sm text-slate-500 dark:text-slate-400"
    >
      Инструкции по приготовлению еще не добавлены.
    </div>
  </section>
</template>