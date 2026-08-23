import {createRouter, createWebHistory, type RouteRecordRaw} from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/HomePage.vue'),
  },
  {
    path: '/recipes/:slug',
    name: 'recipe-detail',
    component: () => import('@/pages/RecipeDetailPage.vue'),
  },
  {
    path: '/auth/login',
    name: 'login',
    component: () => import('@/pages/LoginPage.vue'),
    meta: {guestOnly: true},
  },
  {
    path: '/auth/register',
    name: 'register',
    component: () => import('@/pages/RegisterPage.vue'),
    meta: {guestOnly: true},
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return {top: 0};
  },
});