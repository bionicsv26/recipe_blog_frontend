<template>
  <div class="min-h-screen bg-slate-50 py-8 dark:bg-slate-950">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Заголовок страницы -->
      <div class="mb-8 flex flex-col gap-1.5">
        <div class="flex items-center gap-2.5">
          <font-awesome-icon :icon="['fas', 'shield-halved']" class="text-xl text-orange-600" />
          <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Панель администрирования
          </h1>
        </div>
        <p class="text-xs text-slate-500 dark:text-slate-400">
          Управление каталогом рецептов, модерация пользовательских отзывов и редактирование
          таксономий
        </p>
      </div>

      <!-- Вкладки навигации -->
      <div class="mb-6 flex border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          class="flex items-center gap-2 border-b-2 px-5 py-3 text-xs font-semibold transition-all"
          :class="
            activeTab === 'recipes'
              ? 'border-orange-600 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          "
          @click="setTab('recipes')"
        >
          <font-awesome-icon :icon="['fas', 'utensils']" />
          <span>Рецепты и публикации</span>
        </button>

        <button
          type="button"
          class="flex items-center gap-2 border-b-2 px-5 py-3 text-xs font-semibold transition-all"
          :class="
            activeTab === 'taxonomies'
              ? 'border-orange-600 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          "
          @click="setTab('taxonomies')"
        >
          <font-awesome-icon :icon="['fas', 'tags']" />
          <span>Категории и теги</span>
        </button>

        <button
          type="button"
          class="flex items-center gap-2 border-b-2 px-5 py-3 text-xs font-semibold transition-all"
          :class="
            activeTab === 'reviews'
              ? 'border-orange-600 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          "
          @click="setTab('reviews')"
        >
          <font-awesome-icon :icon="['fas', 'star']" />
          <span>Отзывы</span>
        </button>
      </div>

      <!-- Компонент выбранной вкладки -->
      <AdminRecipesTab v-if="activeTab === 'recipes'" />
      <AdminCategoriesTagsTab v-else-if="activeTab === 'taxonomies'" />
      <AdminReviewsTab v-else-if="activeTab === 'reviews'" />
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {useRoute, useRouter} from 'vue-router';
import AdminRecipesTab from '@/components/admin/AdminRecipesTab.vue';
import AdminCategoriesTagsTab from '@/components/admin/AdminCategoriesTagsTab.vue';
import AdminReviewsTab from '@/components/admin/AdminReviewsTab.vue';

type AdminTab = 'recipes' | 'taxonomies' | 'reviews';

const route = useRoute();
const router = useRouter();

const activeTab = computed<AdminTab>(() => {
  const tab = route.query.tab as AdminTab;
  return ['recipes', 'taxonomies', 'reviews'].includes(tab) ? tab : 'recipes';
});

function setTab(tab: AdminTab) {
  void router.replace({query: {...route.query, tab}});
}
</script>
