<script setup lang="ts">
import {computed} from 'vue';
import {RouterLink} from 'vue-router';
import type {RecipeDetail} from '@/types/recipe';
import UserAvatar from '@/components/common/UserAvatar.vue';

interface Props {
  author?: RecipeDetail['author'] | null;
}

const props = defineProps<Props>();

const username = computed(() => props.author?.profile?.username ?? '');
const avatarUrl = computed(() => props.author?.profile?.avatarUrl ?? null);
</script>

<template>
  <section
    v-if="author"
    class="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
  >
    <!-- Аватар и базовая информация -->
    <div class="flex items-center gap-4">
      <UserAvatar :src="avatarUrl" :name="username" size="2xl" shape="square" :ring="2" />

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
          v-if="author.profile?.bio"
          class="mt-1 line-clamp-2 max-w-md text-xs text-slate-600 dark:text-slate-400"
        >
          {{ author.profile?.bio }}
        </p>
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
