import {createRouter, createWebHistory, type RouteRecordRaw} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {Role} from '@/types/auth.types';

// Расширение типов RouteMeta для строгой типизации TypeScript
declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean;
    guestOnly?: boolean;
    roles?: Role[];
    layout?: string;
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/RecipesPage.vue'),
    meta: {layout: 'default'},
  },
  {
    path: '/recipes',
    name: 'recipes',
    component: () => import('@/pages/RecipesPage.vue'),
    meta: {layout: 'default'},
  },
  // ВАЖНО: /recipes/create должен быть ОБЯЗАТЕЛЬНО перед /recipes/:slug
  {
    path: '/recipes/create',
    name: 'recipe-create',
    component: () => import('@/pages/RecipeEditorPage.vue'),
    meta: {
      requiresAuth: true,
      // roles: [Role.CHEF, Role.MODERATOR, Role.ADMIN],
      layout: 'default',
    },
  },
  {
    path: '/recipes/:slug',
    name: 'recipe-detail',
    component: () => import('@/pages/RecipeDetailPage.vue'),
    meta: {layout: 'default'},
  },
  {
    path: '/recipes/:slug/edit',
    name: 'recipe-edit',
    component: () => import('@/pages/RecipeEditorPage.vue'),
    meta: {
      requiresAuth: true,
      roles: [Role.CHEF, Role.MODERATOR, Role.ADMIN],
      layout: 'default',
    },
  },
  {
    path: '/admin',
    name: 'admin-dashboard',
    component: () => import('@/pages/admin/AdminDashboardPage.vue'),
    meta: {
      requiresAuth: true,
      requiredRole: ['ADMIN', 'MODERATOR'],
    },
    beforeEnter: () => {
      const authStore = useAuthStore();
      if (!authStore.isAdmin && !authStore.isModerator) {
        return {path: '/'};
      }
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
    path: '/cabinet/favorites',
    name: 'cabinet-favorites',
    component: () => import('@/pages/FavoritesPage.vue'),
    meta: {
      requiresAuth: true,
      layout: 'cabinet',
    },
  },
  {
    path: '/cabinet/recipes',
    name: 'cabinet-recipes',
    component: () => import('@/pages/MyRecipesPage.vue'),
    meta: {
      requiresAuth: true,
      roles: [Role.CHEF, Role.MODERATOR, Role.ADMIN],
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

// Глобальный Navigation Guard
router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  // Дожидаемся инициализации токена и профиля при первой загрузке или F5
  if (!authStore.isInitialized) {
    await authStore.initAuth();
  }

  const isAuthenticated = authStore.isAuthenticated;
  const userRole = authStore.user?.role;

  // 1. Проверка требования авторизации
  if (to.meta.requiresAuth && !isAuthenticated) {
    return {name: 'login', query: {redirect: to.fullPath}};
  }

  // 2. Проверка маршрутов только для неавторизованных
  if (to.meta.guestOnly && isAuthenticated) {
    return {name: 'home'};
  }

  // 3. Проверка прав доступа по ролям
  if (to.meta.roles && to.meta.roles.length > 0) {
    if (!userRole || !to.meta.roles.includes(userRole)) {
      return {name: 'forbidden'};
    }
  }

  return true;
});

export default router;