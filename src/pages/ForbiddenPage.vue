<script setup lang="ts">
import {RouterLink} from 'vue-router';
import {RouteName} from '@/router/route-names';
</script>

<template>
  <main class="min-h-[70vh] flex items-center justify-center px-4">
    <div
      class="max-w-md w-full text-center bg-white p-8 rounded-2xl shadow-sm border border-gray-100"
    >
      <div
        class="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold"
      >
        403
      </div>
      <h1 class="text-2xl font-bold text-gray-900 mb-2">Доступ ограничен</h1>
      <p class="text-gray-500 mb-6 text-sm">
        У вашего аккаунта недостаточно прав для просмотра этого раздела.
      </p>
      <RouterLink
        :to="{name: RouteName.recipes}"
        class="inline-block px-6 py-2.5 bg-orange-600 text-white rounded-xl font-medium hover:bg-orange-700 transition"
      >
        Вернуться на главную
      </RouterLink>
    </div>
  </main>
</template>
