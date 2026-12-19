import {
  AbilityBuilder,
  createMongoAbility,
  type ExtractSubjectType,
  type InferSubjects,
  type MongoAbility,
  subject as caslSubject,
} from '@casl/ability';
import {Role} from '@/types/auth.types';
import type {RecipeDetail, RecipeSummary} from '@/types/recipe';
import type {Review} from '@/types/review';

export const Action = {
  Manage: 'manage',
  Create: 'create',
  Read: 'read',
  Update: 'update',
  Delete: 'delete',
} as const;

export type Action = (typeof Action)[keyof typeof Action];

export type AppSubjects =
  | 'all'
  | 'Recipe'
  | 'Review'
  | 'Tag'
  | 'Category'
  | 'Favorite'
  | 'Upload'
  | 'User'
  | InferSubjects<RecipeDetail | RecipeSummary | Review, true>;

export type AppAbility = MongoAbility<[Action, AppSubjects]>;

export const ability = createMongoAbility<AppAbility>([], {
  detectSubjectType: (item) => {
    if (!item || typeof item === 'string') {
      return item;
    }
    const obj = item as Record<string, unknown>;
    if (typeof obj.__typename === 'string') {
      return obj.__typename as ExtractSubjectType<AppSubjects>;
    }
    if ('prepTime' in obj || 'cookTime' in obj) return 'Recipe';
    if ('rating' in obj && 'comment' in obj) return 'Review';
    const ctor = obj.constructor as {name?: string} | undefined;
    return (ctor?.name ?? 'all') as ExtractSubjectType<AppSubjects>;
  },
});

export const subject = caslSubject;

export function defineRulesFor(user: {id: string; role: Role} | null) {
  const {can, rules} = new AbilityBuilder<AppAbility>(createMongoAbility);

  // Публичные права (для гостей и авторизованных)
  can(Action.Read, 'Recipe', {isPublished: true});
  can(Action.Read, 'Category');
  can(Action.Read, 'Tag');
  can(Action.Read, 'Review');

  if (!user) {
    return rules;
  }

  // Базовые права авторизованного пользователя
  can(Action.Create, 'Upload');

  switch (user.role) {
    case Role.ADMIN:
      can(Action.Manage, 'all');
      break;

    case Role.MODERATOR:
      can(Action.Read, 'all');
      can(Action.Create, 'Recipe');
      can(Action.Delete, 'Recipe');
      can(Action.Update, 'Recipe', {authorId: user.id});
      can(Action.Create, 'Review');
      can(Action.Delete, 'Review');
      can(Action.Update, 'Review', {userId: user.id});
      can(Action.Create, 'Tag');
      can(Action.Update, 'Tag');
      can(Action.Delete, 'Tag');
      can(Action.Create, 'Category');
      can(Action.Manage, 'Upload');
      can(Action.Create, 'Favorite');
      can(Action.Delete, 'Favorite', {userId: user.id});
      break;

    case Role.CHEF:
      can(Action.Create, 'Recipe');
      can(Action.Read, 'Recipe', {authorId: user.id});
      can(Action.Update, 'Recipe', {authorId: user.id});
      can(Action.Delete, 'Recipe', {authorId: user.id});
      can(Action.Create, 'Review');
      can(Action.Update, 'Review', {userId: user.id});
      can(Action.Delete, 'Review', {userId: user.id});
      can(Action.Create, 'Tag');
      can(Action.Manage, 'Upload');
      can(Action.Create, 'Favorite');
      can(Action.Delete, 'Favorite', {userId: user.id});
      break;

    case Role.USER:
    default:
      can(Action.Create, 'Review');
      can(Action.Update, 'Review', {userId: user.id});
      can(Action.Delete, 'Review', {userId: user.id});
      can(Action.Create, 'Favorite');
      can(Action.Delete, 'Favorite', {userId: user.id});
      break;
  }

  return rules;
}
