import type {LocationQuery, LocationQueryRaw} from 'vue-router';
import type {RecipeDifficulty, RecipeQueryParams} from '@/types/recipe';

export interface CatalogFilters {
  search: string;
  categorySlug: string;
  tagSlugs: string[];
  difficulty: RecipeDifficulty | '';
  maxTime: number | null;
  authorId: string;
  sortBy: NonNullable<RecipeQueryParams['sortBy']>;
  sortOrder: NonNullable<RecipeQueryParams['sortOrder']>;
}

export const DEFAULT_FILTERS: CatalogFilters = {
  search: '',
  categorySlug: '',
  tagSlugs: [],
  difficulty: '',
  maxTime: null,
  authorId: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

const SORT_BY: readonly string[] = ['createdAt', 'rating', 'popular', 'cookTime'];
const DIFFICULTIES: readonly string[] = ['EASY', 'MEDIUM', 'HARD'];

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function positiveInt(value: unknown): number | null {
  const n = Number(str(value));
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * URL → фильтры. Единственное место разбора query: значения приходят
 * строками, массивами или null, и доверять им нельзя — ссылка может быть
 * составлена вручную.
 */
export function parseCatalogQuery(q: LocationQuery): {filters: CatalogFilters; page: number} {
  const rawTags = q.tagSlugs ?? q.tagSlug;
  const tagSlugs = (Array.isArray(rawTags) ? rawTags : [rawTags]).filter(
    (t): t is string => typeof t === 'string' && t.length > 0,
  );

  const difficulty = str(q.difficulty);
  const sortBy = str(q.sortBy);

  return {
    filters: {
      search: str(q.search),
      categorySlug: str(q.categorySlug),
      tagSlugs,
      difficulty: DIFFICULTIES.includes(difficulty) ? (difficulty as RecipeDifficulty) : '',
      maxTime: positiveInt(q.maxTime),
      authorId: str(q.authorId),
      sortBy: SORT_BY.includes(sortBy)
        ? (sortBy as CatalogFilters['sortBy'])
        : DEFAULT_FILTERS.sortBy,
      sortOrder: str(q.sortOrder) === 'asc' ? 'asc' : 'desc',
    },
    page: positiveInt(q.page) ?? 1,
  };
}

/** Фильтры → URL. Значения по умолчанию опускаем, чтобы адрес был читаемым. */
export function buildCatalogQuery(filters: CatalogFilters, page: number): LocationQueryRaw {
  const q: LocationQueryRaw = {};
  if (filters.search.trim()) q.search = filters.search.trim();
  if (filters.categorySlug) q.categorySlug = filters.categorySlug;
  if (filters.tagSlugs.length) q.tagSlugs = [...filters.tagSlugs];
  if (filters.difficulty) q.difficulty = filters.difficulty;
  if (filters.maxTime !== null) q.maxTime = String(filters.maxTime);
  if (filters.authorId) q.authorId = filters.authorId;
  if (filters.sortBy !== DEFAULT_FILTERS.sortBy) q.sortBy = filters.sortBy;
  if (filters.sortOrder !== DEFAULT_FILTERS.sortOrder) q.sortOrder = filters.sortOrder;
  if (page > 1) q.page = String(page);
  return q;
}
