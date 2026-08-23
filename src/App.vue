<script
    setup
    lang="ts"
>
import {computed} from 'vue';
import {useRoute, RouterView} from 'vue-router';
import DefaultLayout from '@/layouts/DefaultLayout.vue';
import AuthLayout from '@/layouts/AuthLayout.vue';
import CabinetLayout from '@/layouts/CabinetLayout.vue';

const route = useRoute();

const layoutComponent = computed(() => {
  switch (route.meta.layout) {
    case 'auth':
      return AuthLayout;
    case 'cabinet':
      return CabinetLayout;
    case 'default':
    default:
      return DefaultLayout;
  }
});
</script>

<template>
  <component :is="layoutComponent">
    <RouterView />
  </component>
</template>