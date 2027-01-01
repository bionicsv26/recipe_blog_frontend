<script setup lang="ts">
import {RouterLink} from 'vue-router';
import {RouteName} from '@/router/route-names';
</script>

<template>
  <div class="min-h-screen flex flex-col justify-center items-center bg-gray-50 px-4 py-12">
    <!-- Логотип над карточкой -->
    <div class="mb-8 text-center">
      <RouterLink
        :to="{name: RouteName.recipes}"
        class="inline-flex items-center gap-2 text-2xl font-bold text-orange-600"
      >
        <font-awesome-icon icon="utensils" />
        <span>RecipeBlog</span>
      </RouterLink>
    </div>

    <!-- Карточка формы -->
    <div class="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
      <slot />
    </div>

    <!-- Ссылка возврата на главную -->
    <div class="mt-6 text-center text-sm text-gray-500">
      <RouterLink :to="{name: RouteName.recipes}" class="hover:text-gray-900 transition">
        &larr; На главную страницу
      </RouterLink>
    </div>
  </div>
</template>
