import {createRouter, createWebHistory, type RouteRecordRaw} from 'vue-router';
import {useAuthStore} from '@/stores/auth.store';
import {Role} from '@/types/auth.types';
import {RouteName} from '@/router/route-names';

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
    redirect: '/recipes',
  },
  {
    path: '/recipes',
    name: RouteName.recipes,
    component: () => import('@/pages/RecipesPage.vue'),
    meta: {layout: 'default'},
  },
  {
    path: '/recipes/create',
    name: RouteName.recipeCreate,
    component: () => import('@/pages/RecipeEditorPage.vue'),
    meta: {
      requiresAuth: true,
      // USER не имеет Create Recipe в CASL: без roles он доходит до формы
      // и получает 403 только на отправке.
      roles: [Role.CHEF, Role.MODERATOR, Role.ADMIN],
      layout: 'default',
    },
  },
  {
    path: '/recipes/:slug',
    name: RouteName.recipeDetail,
    component: () => import('@/pages/RecipeDetailPage.vue'),
    meta: {layout: 'default'},
  },
  {
    path: '/recipes/:slug/edit',
    name: RouteName.recipeEdit,
    component: () => import('@/pages/RecipeEditorPage.vue'),
    meta: {
      requiresAuth: true,
      roles: [Role.CHEF, Role.MODERATOR, Role.ADMIN],
      layout: 'default',
    },
  },
  {
    path: '/admin',
    name: RouteName.adminDashboard,
    component: () => import('@/pages/admin/AdminDashboardPage.vue'),
    meta: {
      requiresAuth: true,
      roles: [Role.MODERATOR, Role.ADMIN],
      layout: 'default',
    },
  },
  {
    path: '/cabinet/profile',
    name: RouteName.cabinetProfile,
    component: () => import('@/pages/ProfilePage.vue'),
    meta: {
      requiresAuth: true,
      layout: 'cabinet',
    },
  },
  {
    path: '/cabinet/favorites',
    name: RouteName.cabinetFavorites,
    component: () => import('@/pages/FavoritesPage.vue'),
    meta: {
      requiresAuth: true,
      layout: 'cabinet',
    },
  },
  {
    path: '/cabinet/recipes',
    name: RouteName.cabinetRecipes,
    component: () => import('@/pages/MyRecipesPage.vue'),
    meta: {
      requiresAuth: true,
      roles: [Role.CHEF, Role.MODERATOR, Role.ADMIN],
      layout: 'cabinet',
    },
  },
  {
    path: '/auth/login',
    name: RouteName.login,
    component: () => import('@/pages/LoginPage.vue'),
    meta: {guestOnly: true, layout: 'auth'},
  },
  {
    path: '/auth/register',
    name: RouteName.register,
    component: () => import('@/pages/RegisterPage.vue'),
    meta: {guestOnly: true, layout: 'auth'},
  },
  {
    path: '/auth/forgot-password',
    name: RouteName.forgotPassword,
    component: () => import('@/pages/ForgotPasswordPage.vue'),
    meta: {
      guestOnly: true,
      layout: 'auth',
    },
  },
  {
    path: '/auth/reset-password',
    name: RouteName.resetPassword,
    component: () => import('@/pages/ResetPasswordPage.vue'),
    meta: {
      guestOnly: true,
      layout: 'auth',
    },
  },
  {
    path: '/forbidden',
    name: RouteName.forbidden,
    component: () => import('@/pages/ForbiddenPage.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: RouteName.notFound,
    component: () => import('@/pages/NotFoundPage.vue'),
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // Назад/вперёд должны возвращать на прежнее место, а не в начало.
    if (savedPosition) return savedPosition;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (to.hash) {
      return {el: to.hash, behavior: reduce ? 'auto' : 'smooth'};
    }

    // Смена только query — пагинация или фильтр: прокруткой управляет страница.
    if (to.path === from.path) return false;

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
    return {name: RouteName.login, query: {redirect: to.fullPath}};
  }

  // 2. Проверка маршрутов только для неавторизованных
  if (to.meta.guestOnly && isAuthenticated) {
    return {name: RouteName.recipes};
  }

  // 3. Проверка прав доступа по ролям
  if (to.meta.roles && to.meta.roles.length > 0) {
    if (!userRole || !to.meta.roles.includes(userRole)) {
      return {name: RouteName.forbidden};
    }
  }

  return true;
});

export default router;
