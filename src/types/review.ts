import type {AuthorProfile} from './recipe';

export interface Review {
  id: string;
  recipeId: string;
  rating: number; // 1 - 5
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  user: AuthorProfile;
}

export interface CreateReviewDto {
  rating: number;
  comment?: string;
}

export interface ReviewsResponse {
  data: Review[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    averageRating: number;
  };
}