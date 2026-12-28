import type {RecipeSummary} from './recipe';

/**
 * GET /favorites отдаёт плоский рецепт с датой добавления, а не обёртку
 * FavoriteItem. Прежний интерфейс описывал форму, которой сервер не возвращал.
 */
export type FavoriteRecipe = RecipeSummary & {addedAt: string};

export interface FavoritesMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FavoritesResponse {
  items: FavoriteRecipe[];
  meta: FavoritesMeta;
}
