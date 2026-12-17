<script setup lang="ts">
import { computed, watch, onMounted, onUnmounted } from 'vue';
import type { RecipeFormValues } from '@/schemas/recipe.schema';
import type { Category } from '@/types/recipe';
import RecipeIngredients from './RecipeIngredients.vue';
import RecipeSteps from './RecipeSteps.vue';

interface Props {
  isOpen: boolean;
  form: RecipeFormValues;
  categoriesList: Category[];
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'publish'): void;
}>();

const difficultyMap: Record<string, { label: string; class: string }> = {
  EASY: {
    label: 'Легко',
    class: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
  },
  MEDIUM: {
    label: 'Средне',
    class: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
  },
  HARD: {
    label: 'Сложно',
    class: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
  },
};

const selectedCategories = computed(() => {
  return props.categoriesList.filter((cat) => props.form.categoryIds.includes(cat.id));
});

const totalTime = computed(() => {
  return (props.form.prepTime || 0) + (props.form.cookTime || 0);
});

// Адаптация структуры шагов под формат RecipeStep
const previewSteps = computed(() => {
  return props.form.steps.map((step, idx) => ({
    id: `preview-step-${idx}`,
    stepNumber: step.stepNumber || idx + 1,
    instruction: step.description,
    imageUrl: step.imageUrl ?? null,
  }));
});

// Адаптация структуры ингредиентов под RecipeIngredient
const previewIngredients = computed(() => {
  return props.form.ingredients.map((ing, idx) => ({
    id: `preview-ing-${idx}`,
    name: ing.name,
    amount: ing.amount,
    unit: ing.unit,
    note: null,
    order: idx + 1
  }));
});

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.isOpen) {
    emit('close');
  }
}

watch(
  () => props.isOpen,
  (val) => {
    if (val) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  },
);

onMounted(() => window.addEventListener('keydown', handleKeydown));
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <!-- Затемнение фона -->
      <div
        class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        @click="emit('close')"
      />

      <!-- Модальное окно -->
      <div
        class="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <!-- Шапка окна -->
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div class="flex items-center gap-2">
            <span
              class="inline-flex items-center rounded-lg bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-700 dark:bg-orange-950 dark:text-orange-300"
            >
              Режим предпросмотра
            </span>
            <span class="text-xs text-slate-400">Так рецепт увидят другие пользователи</span>
          </div>

          <button
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            @click="emit('close')"
          >
            <font-awesome-icon
              :icon="['fas', 'xmark']"
              class="text-base"
            />
          </button>
        </div>

        <!-- Скроллируемая область контента -->
        <div class="flex-1 overflow-y-auto p-6 sm:p-8">
          <div class="flex flex-col gap-8">
            <!-- Hero блок превью -->
            <div class="flex flex-col gap-5">
              <!-- Теги и категории -->
              <div class="flex flex-wrap items-center gap-2">
                <span
                  v-for="cat in selectedCategories"
                  :key="cat.id"
                  class="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {{ cat.name }}
                </span>
                <span
                  v-for="tag in form.tags"
                  :key="tag"
                  class="rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-600 dark:bg-orange-950/40 dark:text-orange-300"
                >
                  #{{ tag }}
                </span>
              </div>

              <!-- Заголовок и описание -->
              <div>
                <h1 class="text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-slate-100">
                  {{ form.title || 'Без названия' }}
                </h1>
                <p
                  v-if="form.description"
                  class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400"
                >
                  {{ form.description }}
                </p>
              </div>

              <!-- Характеристики (время, порции, сложность) -->
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div class="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/40">
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-300"
                  >
                    <font-awesome-icon :icon="['fas', 'clock']" />
                  </div>
                  <div>
                    <div class="text-[10px] uppercase font-bold text-slate-400">
                      Всего
                    </div>
                    <div class="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {{ totalTime }} мин
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/40">
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300"
                  >
                    <font-awesome-icon :icon="['fas', 'utensils']" />
                  </div>
                  <div>
                    <div class="text-[10px] uppercase font-bold text-slate-400">
                      Порции
                    </div>
                    <div class="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {{ form.servings }} шт
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/40">
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-300"
                  >
                    <font-awesome-icon :icon="['fas', 'gauge-high']" />
                  </div>
                  <div>
                    <div class="text-[10px] uppercase font-bold text-slate-400">
                      Сложность
                    </div>
                    <div class="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {{
                        difficultyMap[form.difficulty]?.label || form.difficulty
                      }}
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/40">
                  <div
                    class="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-300"
                  >
                    <font-awesome-icon :icon="['fas', 'fire-burner']" />
                  </div>
                  <div>
                    <div class="text-[10px] uppercase font-bold text-slate-400">
                      Варка/Жарка
                    </div>
                    <div class="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {{ form.cookTime }} мин
                    </div>
                  </div>
                </div>
              </div>

              <!-- Обложка -->
              <div
                v-if="form.coverImageUrl"
                class="aspect-[16/9] w-full overflow-hidden rounded-3xl bg-slate-100 shadow-sm dark:bg-slate-800"
              >
                <img
                  :src="form.coverImageUrl"
                  :alt="form.title"
                  class="h-full w-full object-cover"
                >
              </div>
            </div>

            <!-- Интерактивные ингредиенты -->
            <RecipeIngredients
              :ingredients="previewIngredients"
              :base-servings="form.servings || 1"
            />

            <!-- Пошаговые инструкции -->
            <RecipeSteps :steps="previewSteps" />
          </div>
        </div>

        <!-- Подвал модалки с кнопками действий -->
        <div
          class="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            class="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            @click="emit('close')"
          >
            Вернуться к редактированию
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-orange-700"
            @click="emit('publish')"
          >
            <font-awesome-icon :icon="['fas', 'paper-plane']" />
            <span>Опубликовать рецепт</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>