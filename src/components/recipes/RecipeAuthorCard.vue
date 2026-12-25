<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {RouterLink} from 'vue-router';
import apiClient from '@/api/client';
import {runAction} from '@/api/error-reporting';
import {recipesLabel} from '@/utils/pluralize';
import type {RecipeDetail} from '@/types/recipe';
import UserAvatar from '@/components/common/UserAvatar.vue';

interface Props {
  author?: RecipeDetail['author'] | null;
}

const props = defineProps<Props>();

const username = computed(() => props.author?.profile?.username ?? '');
const avatarUrl = computed(() => props.author?.profile?.avatarUrl ?? null);
const authorId = computed(() => props.author?.id ?? null);

const recipesCount = ref<number | null>(null);
const isLoadingCount = ref(false);

let currentRequestId = 0;

/**
 * Счётчик берётся из meta.total каталога с фильтром по автору: эндпоинт уже
 * поддерживает authorId, поэтому отдельный запрос не обходит авторов в цикле
 * и не требует правок схемы ответа. limit=1 — тело списка не используется.
 */
async function loadCount(id: string | null) {
  const requestId = ++currentRequestId;

  if (!id) {
    recipesCount.value = null;
    isLoadingCount.value = false;
    return;
  }

  recipesCount.value = null;
  isLoadingCount.value = true;

  const res = await runAction(
    () =>
      apiClient.get<{meta: {total: number}}>('/recipes', {
        params: {authorId: id, limit: 1, page: 1},
      }),
    {
      fallback: 'Не удалось загрузить число рецептов автора',
      channel: 'silent',
    },
  );

  if (requestId !== currentRequestId) return;
  isLoadingCount.value = false;

  if (!res.ok) {
    recipesCount.value = null;
    return;
  }

  recipesCount.value = res.data.data.meta.total;
}

watch(authorId, (id) => void loadCount(id), {immediate: true});

const countLabel = computed(() => {
  const count = recipesCount.value;
  if (count === null) return '';
  if (count === 0) return 'Нет опубликованных рецептов';
  return `${count} ${recipesLabel(count)}`;
});
</script>

<template>
  <section
    v-if="author"
    class="relative flex flex-col gap-5 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
  >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-emerald-100/50 blur-3xl dark:bg-emerald-900/20"
    />

    <!-- Аватар и базовая информация -->
    <div class="relative flex items-center gap-4">
      <UserAvatar :src="avatarUrl" :name="username" size="2xl" shape="square" :ring="2" />

      <div class="flex min-w-0 flex-col">
        <span
          class="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
        >
          Автор рецепта
        </span>
        <h3 class="truncate text-lg font-bold text-slate-900 dark:text-slate-100">
          {{ username || 'Аноним' }}
        </h3>

        <p
          v-if="author.profile?.bio"
          class="mt-1 line-clamp-2 max-w-md text-xs text-slate-600 dark:text-slate-400"
        >
          {{ author.profile?.bio }}
        </p>

        <div class="mt-2.5 flex items-center gap-2" :aria-busy="isLoadingCount">
          <span
            v-if="isLoadingCount"
            aria-hidden="true"
            class="h-6 w-28 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none dark:bg-slate-800"
          />
          <span
            v-else-if="recipesCount !== null"
            class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            <font-awesome-icon icon="book-open" class="text-[11px]" aria-hidden="true" />
            {{ countLabel }}
          </span>
        </div>
      </div>
    </div>

    <!-- Кнопка перехода к рецептам автора -->
    <RouterLink
      v-if="author.id"
      :to="{path: '/recipes', query: {authorId: author.id}}"
      class="relative inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-200 dark:focus-visible:ring-offset-slate-900"
    >
      <font-awesome-icon icon="book-open" aria-hidden="true" />
      <span>Все рецепты автора</span>
      <span
        v-if="recipesCount !== null && recipesCount > 0"
        class="ml-0.5 rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-700 dark:bg-slate-700 dark:text-slate-200"
      >
        {{ recipesCount }}
      </span>
    </RouterLink>
  </section>
</template>
