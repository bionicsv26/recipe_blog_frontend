<script setup lang="ts">
import {computed} from 'vue';
import {RouterLink} from 'vue-router';
import type {AuthorProfile} from '@/types/recipe';

interface Props {
  author?:
    | (AuthorProfile & {
        bio?: string | null;
        recipesCount?: number;
      })
    | null;
}

const props = defineProps<Props>();

const username = computed(() => props.author?.profile?.username ?? '');
const avatarUrl = computed(() => props.author?.profile?.avatarUrl ?? null);
const initial = computed(() => username.value.charAt(0).toUpperCase() || 'U');
</script>

<template>
  <section
    v-if="author"
    class="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
  >
    <!-- Аватар и базовая информация -->
    <div class="flex items-center gap-4">
      <img
        v-if="avatarUrl"
        :src="avatarUrl"
        :alt="username || 'Автор'"
        class="h-16 w-16 rounded-2xl object-cover ring-2 ring-slate-200 dark:ring-slate-700"
      />
      <div
        v-else
        class="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-xl font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        {{ initial }}
      </div>

      <div class="flex flex-col">
        <span
          class="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
        >
          Автор рецепта
        </span>
        <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100">
          {{ username || 'Аноним' }}
        </h3>
        <p
          v-if="author.bio"
          class="mt-1 line-clamp-2 max-w-md text-xs text-slate-600 dark:text-slate-400"
        >
          {{ author.bio }}
        </p>
        <span
          v-if="author.recipesCount"
          class="mt-1 text-xs text-emerald-600 dark:text-emerald-400"
        >
          {{ author.recipesCount }} рецептов опубликовано
        </span>
      </div>
    </div>

    <!-- Кнопка перехода к рецептам автора -->
    <RouterLink
      v-if="author.id"
      :to="{path: '/recipes', query: {authorId: author.id}}"
      class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
    >
      <font-awesome-icon icon="book-open" />
      <span>Все рецепты автора</span>
    </RouterLink>
  </section>
</template>
