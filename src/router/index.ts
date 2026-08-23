import {createRouter, createWebHistory, type RouteRecordRaw} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {Role} from '@/types/auth.types';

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
    path: '/recipes/create',
    name: 'recipe-create',
    component: () => import('@/pages/RecipeEditorPage.vue'),
    meta: {
      requiresAuth: true,
      roles: [Role.CHEF, Role.MODERATOR, Role.ADMIN],
    },
  },
  {
    path: '/admin',
    name: 'admin-dashboard',
    component: () => import('@/pages/AdminDashboardPage.vue'),
    meta: {
      requiresAuth: true,
      roles: [Role.ADMIN, Role.MODERATOR],
    },
  },
  {
    path: '/cabinet/profile',
    name: 'cabinet-profile',
    component: () => import('@/pages/ProfilePage.vue'),
    meta: {
      requiresAuth: true,
      layout: 'cabinet',
    },
  },
  {
    path: '/auth/login',
    name: 'login',
    component: () => import('@/pages/LoginPage.vue'),
    meta: {guestOnly: true, layout: 'auth'},
  },
  {
    path: '/auth/register',
    name: 'register',
    component: () => import('@/pages/RegisterPage.vue'),
    meta: {guestOnly: true, layout: 'auth'},
  },
  {
    path: '/auth/forgot-password',
    name: 'forgot-password',
    component: () => import('@/pages/ForgotPasswordPage.vue'),
    meta: {
      guestOnly: true,
      layout: 'auth',
    },
  },
  {
    path: '/auth/reset-password',
    name: 'reset-password',
    component: () => import('@/pages/ResetPasswordPage.vue'),
    meta: {
      guestOnly: true,
      layout: 'auth',
    },
  },
  {
    path: '/forbidden',
    name: 'forbidden',
    component: () => import('@/pages/ForbiddenPage.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFoundPage.vue'),
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return {top: 0};
  },
});

// Глобальный Navigation Guard (Modern Return Style)
router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  if (!authStore.isInitialized) {
    await authStore.initAuth();
  }

  const {isAuthenticated, hasRole} = authStore;

  // 1. Маршрут только для гостей
  if (to.meta.guestOnly && isAuthenticated) {
    return {name: 'home'};
  }

  // 2. Требуется авторизация
  if (to.meta.requiresAuth && !isAuthenticated) {
    return {
      name: 'login',
      query: {redirect: to.fullPath},
    };
  }

  // 3. Проверка прав по ролям
  if (to.meta.roles && to.meta.roles.length > 0) {
    const hasRequiredRole = to.meta.roles.some((role) => hasRole(role));

    if (!hasRequiredRole) {
      return {name: 'forbidden'};
    }
  }

  // Разрешить переход дальше
  return true;
});

export default router;