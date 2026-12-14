import type { Schema, RequestBody } from "./api";

export type Review = Schema<"ReviewResponseDto">;
export type ReviewImage = Review["images"][number];

/** { items, meta } — averageRating здесь нет, он в рецепте */
export type ReviewsResponse = Schema<"ReviewListResponseDto">;

export type CreateReviewDto = RequestBody<
  "/recipes/{recipeId}/reviews",
  "post"
>;
