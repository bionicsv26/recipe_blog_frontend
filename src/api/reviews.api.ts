import apiClient from './client';
import type {CreateReviewDto, Review, ReviewsResponse} from '@/types/review';

export const reviewsApi = {
  /**
   * Получение отзывов рецепта с пагинацией
   */
  async getRecipeReviews(
    recipeId: string,
    page = 1,
    limit = 10,
  ): Promise<ReviewsResponse> {
    const response = await apiClient.get<ReviewsResponse>(
      `/recipes/${recipeId}/reviews`,
      {
        params: {page, limit},
      },
    );
    return response.data;
  },

  /**
   * Добавление отзыва к рецепту
   */
  async addReview(recipeId: string, dto: CreateReviewDto): Promise<Review> {
    const response = await apiClient.post<Review>(
      `/recipes/${recipeId}/reviews`,
      dto,
    );
    return response.data;
  },

  /**
   * Удаление отзыва (автором или модератором)
   */
  async deleteReview(reviewId: string): Promise<void> {
    await apiClient.delete(`/reviews/${reviewId}`);
  },
};