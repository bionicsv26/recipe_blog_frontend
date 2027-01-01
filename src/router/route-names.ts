/**
 * Единственный источник имён маршрутов. Строки совпадают с прежними —
 * URL и закладки не затрагиваются. Имена добавляются только вместе с маршрутом.
 */
export const RouteName = {
  recipes: 'recipes',
  recipeCreate: 'recipe-create',
  recipeDetail: 'recipe-detail',
  recipeEdit: 'recipe-edit',
  adminDashboard: 'admin-dashboard',
  cabinetProfile: 'cabinet-profile',
  cabinetFavorites: 'cabinet-favorites',
  cabinetRecipes: 'cabinet-recipes',
  login: 'login',
  register: 'register',
  forgotPassword: 'forgot-password',
  resetPassword: 'reset-password',
  forbidden: 'forbidden',
  notFound: 'not-found',
} as const;

export type RouteNameValue = (typeof RouteName)[keyof typeof RouteName];
