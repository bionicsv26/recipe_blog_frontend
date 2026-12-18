import type {RecipeSummary} from './recipe';

export interface FavoriteItem {
  id: string;
  recipeId: string;
  userId: string;
  createdAt: string;
  recipe: RecipeSummary;
}

export interface FavoritesResponse {
  data: FavoriteItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
