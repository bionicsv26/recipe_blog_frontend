<script
    setup
    lang="ts"
>
import {useRoute} from 'vue-router';

const route = useRoute();
</script>

<template>
  <main class="max-w-4xl mx-auto px-4 py-8">
    <div class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
      <h1 class="text-3xl font-bold text-gray-900 mb-2">Детали рецепта</h1>
      <p class="text-gray-500">Slug: {{ route.params.slug }}</p>
    </div>
  </main>
</template>