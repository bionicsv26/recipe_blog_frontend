<script
    setup
    lang="ts"
>
import {RouterView, RouterLink} from 'vue-router';
</script>

<template>
  <div class="min-h-screen flex flex-col bg-gray-50">
    <header class="bg-white border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <RouterLink
            to="/"
            class="text-xl font-bold text-primary-600 flex items-center gap-2"
        >
          <font-awesome-icon icon="utensils" />
          <span>RecipeBlog</span>
        </RouterLink>
      </div>
    </header>

    <div class="flex-1">
      <RouterView />
    </div>
  </div>
</template>