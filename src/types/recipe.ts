export type RecipeDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface AuthorProfile {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

export interface Ingredient {
  id?: string;
  name: string;
  amount: number;
  unit: string;
}

export interface RecipeStep {
  id?: string;
  stepNumber: number;
  description: string;
  imageUrl?: string | null;
}

export interface RecipeSummary {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  coverImageUrl: string | null;
  prepTime: number | null; // в минутах
  cookTime: number;        // в минутах
  servings: number;
  difficulty: RecipeDifficulty;
  viewsCount: number;
  averageRating: number;
  ratingsCount: number;
  createdAt: string;
  author: AuthorProfile;
  categories: Category[];
  tags: Tag[];
}

export interface RecipeDetail extends RecipeSummary {
  ingredients: Ingredient[];
  steps: RecipeStep[];
}

export interface RecipeQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  tags?: string[];
  difficulty?: RecipeDifficulty;
  maxTime?: number; // фильтр по общему времени (prep + cook)
  sortBy?: 'createdAt' | 'viewsCount' | 'rating' | 'cookTime';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}