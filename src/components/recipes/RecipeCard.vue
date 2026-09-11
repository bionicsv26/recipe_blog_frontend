<script
    setup
    lang="ts"
>
import {computed, ref} from 'vue';
import {RouterLink, useRouter} from 'vue-router';
import {useAbility} from '@casl/vue';
import {Action, subject} from '@/plugins/casl';
import type {RecipeSummary, RecipeDifficulty} from '@/types/recipe';

const props = defineProps<{
  recipe: RecipeSummary;
}>();

const emit = defineEmits<{
  (e: 'delete', recipeId: string): void;
}>();

const router = useRouter();
const {can} = useAbility();

// Обработка fallback при ошибке загрузки картинки
const imageError = ref(false);

// Проверка прав через CASL
const canEditRecipe = computed(() => {
  return can(
      Action.Update,
      subject('Recipe', {
        ...props.recipe,
        authorId: props.recipe.author?.id,
      }),
  );
});

const canDeleteRecipe = computed(() => {
  return can(
      Action.Delete,
      subject('Recipe', {
        ...props.recipe,
        authorId: props.recipe.author?.id,
      }),
  );
});

function handleEdit(event: Event) {
  event.stopPropagation();
  event.preventDefault();
  router.push(`/recipes/${props.recipe.slug}/edit`);
}

function handleDelete(event: Event) {
  event.stopPropagation();
  event.preventDefault();

  if (window.confirm(`Удалить рецепт «${props.recipe.title}»?`)) {
    emit('delete', props.recipe.id);
  }
}

const totalTime = computed(() => {
  const prep = props.recipe.prepTime || 0;
  const cook = props.recipe.cookTime || 0;
  const total = prep + cook;

  if (total < 60) {
    return `${total} мин`;
  }
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return minutes > 0 ? `${hours} ч ${minutes} мин` : `${hours} ч`;
});

const difficultyConfig = computed<{
  label: string;
  badgeClass: string;
}>(() => {
  const map: Record<RecipeDifficulty, { label: string; badgeClass: string }> = {
    EASY: {
      label: 'Легко',
      badgeClass:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
    },
    MEDIUM: {
      label: 'Средне',
      badgeClass:
          'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
    },
    HARD: {
      label: 'Сложно',
      badgeClass:
          'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
    },
  };

  return map[props.recipe.difficulty] || map.MEDIUM;
});

const formattedRating = computed(() => {
  return (Number(props.recipe.averageRating) || 0).toFixed(1);
});
</script>

<template>
  <article
      class="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
  >
    <!-- Превью обложки -->
    <RouterLink
        :to="`/recipes/${recipe.slug}`"
        class="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800"
        :aria-label="recipe.title"
    >
      <img
          v-if="recipe.coverImageUrl && !imageError"
          :src="recipe.coverImageUrl"
          :alt="recipe.title"
          loading="lazy"
          class="h-full w-full object-cover transition-transform duration-500 will-change-transform group-hover:scale-105"
          @error="imageError = true"
      />

      <!-- Fallback заглушка при отсутствии фото или ошибке сети -->
      <div
          v-else
          class="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 dark:from-slate-800 dark:to-slate-900 dark:text-slate-600"
      >
        <font-awesome-icon
            :icon="['fas', 'utensils']"
            class="text-3xl"
        />
        <span class="text-xs font-medium">Нет фото</span>
      </div>

      <!-- Бейдж рейтинга -->
      <div
          class="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md"
      >
        <font-awesome-icon
            :icon="['fas', 'star']"
            class="text-amber-400"
        />
        <span>{{ formattedRating }}</span>
        <span
            v-if="recipe.ratingsCount > 0"
            class="text-[10px] font-normal text-white/70"
        >
          ({{ recipe.ratingsCount }})
        </span>
      </div>

      <!-- Панель быстрых действий CASL (Редактировать / Удалить) -->
      <div
          v-if="canEditRecipe || canDeleteRecipe"
          class="absolute right-3 top-3 z-10 flex items-center gap-1.5 opacity-90 transition-opacity group-hover:opacity-100"
      >
        <button
            v-if="canEditRecipe"
            type="button"
            class="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md backdrop-blur-md transition-colors hover:bg-white hover:text-emerald-600 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-900 dark:hover:text-emerald-400"
            title="Редактировать рецепт"
            aria-label="Редактировать рецепт"
            @click="handleEdit"
        >
          <font-awesome-icon
              :icon="['fas', 'pen']"
              class="text-[11px]"
          />
        </button>

        <button
            v-if="canDeleteRecipe"
            type="button"
            class="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md backdrop-blur-md transition-colors hover:bg-white hover:text-rose-600 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-900 dark:hover:text-rose-400"
            title="Удалить рецепт"
            aria-label="Удалить рецепт"
            @click="handleDelete"
        >
          <font-awesome-icon
              :icon="['fas', 'trash']"
              class="text-[11px]"
          />
        </button>
      </div>

      <!-- Бейдж первой категории (если есть) -->
      <span
          v-if="recipe.categories && recipe.categories.length > 0 && recipe.categories[0].category"
          class="absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-800 shadow-sm backdrop-blur-md dark:bg-slate-900/90 dark:text-slate-200"
      >
        {{ recipe.categories[0].category.name }}
      </span>
    </RouterLink>

    <!-- Основное содержимое карточки -->
    <div class="flex flex-1 flex-col p-4 sm:p-5">
      <!-- Мета-информация (Сложность и Время) -->
      <div class="mb-3 flex items-center justify-between gap-2 text-xs">
        <span
            class="inline-flex items-center rounded-md border px-2 py-0.5 font-medium"
            :class="difficultyConfig.badgeClass"
        >
          {{ difficultyConfig.label }}
        </span>

        <span
            class="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400"
            title="Общее время приготовления"
        >
          <font-awesome-icon
              :icon="['fas', 'clock']"
              class="text-slate-400 dark:text-slate-500"
          />
          {{ totalTime }}
        </span>
      </div>

      <!-- Заголовок -->
      <h3
          class="mb-2 line-clamp-2 text-base font-bold text-slate-900 transition-colors group-hover:text-emerald-600 dark:text-slate-100 dark:group-hover:text-emerald-400"
      >
        <RouterLink :to="`/recipes/${recipe.slug}`">
          {{ recipe.title }}
        </RouterLink>
      </h3>

      <!-- Краткое описание -->
      <p
          v-if="recipe.description"
          class="mb-4 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400"
      >
        {{ recipe.description }}
      </p>

      <!-- Нижний блок (Автор и просмотры) -->
      <div
          class="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800/80"
      >
        <!-- Автор -->
        <div class="flex items-center gap-2">
          <img
              v-if="recipe.author?.profile?.avatarUrl"
              :src="recipe.author.profile.avatarUrl"
              :alt="recipe.author?.profile?.username || 'Автор'"
              class="h-6 w-6 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
          />
          <div
              v-else
              class="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300"
          >
            {{
              recipe.author?.profile?.username?.charAt(0).toUpperCase() || 'U'
            }}
          </div>
          <span class="max-w-[120px] truncate text-xs font-medium text-slate-700 dark:text-slate-300">
            {{ recipe.author?.profile?.username || 'Аноним' }}
          </span>
        </div>

        <!-- Просмотры -->
        <div
            class="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500"
            title="Количество просмотров"
        >
          <font-awesome-icon :icon="['fas', 'eye']" />
          <span>{{ recipe.viewsCount }}</span>
        </div>
      </div>
    </div>
  </article>
</template>