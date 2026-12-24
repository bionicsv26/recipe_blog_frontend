import {ref, watch, onUnmounted, toValue, type Ref} from 'vue';
import {SavedDraftSchema, type SavedDraft} from '@/schemas/draft.schema';
import type {RecipeFormValues} from '@/schemas/recipe.schema';
import {reportError} from '@/api/error-reporting';

interface AutoSaveOptions {
  storageKey?: string;
  delayMs?: number;
}

export function useRecipeAutoSave(
  formData: RecipeFormValues | Ref<RecipeFormValues>,
  options: AutoSaveOptions = {},
) {
  const {storageKey = 'recipe_editor_draft_new', delayMs = 800} = options;

  const hasDraft = ref(false);
  const draftSavedAt = ref<string | null>(null);
  const lastSavedData = ref<RecipeFormValues | null>(null);

  let timer: ReturnType<typeof setTimeout> | null = null;
  let storageFailureReported = false;

  /**
   * Одно предупреждение на сессию редактора: автосейв идёт каждые 800 мс,
   * сообщать на каждой неудаче нельзя. Дедуп слоя (4 с) не спасает —
   * при непрерывном наборе тост возвращался бы снова и снова.
   */
  function warnStorageOnce(err: unknown) {
    if (storageFailureReported) return;
    storageFailureReported = true;
    reportError(err, {
      fallback: 'Хранилище браузера недоступно или переполнено — черновик не сохраняется',
      title: 'Автосохранение не работает',
    });
  }

  /** getItem бросает в приватном режиме Safari и при заблокированных cookie. */
  function readRaw(): string | null {
    try {
      return localStorage.getItem(storageKey);
    } catch (err: unknown) {
      warnStorageOnce(err);
      return null;
    }
  }

  function checkDraft(): boolean {
    const raw = readRaw();
    if (!raw) {
      hasDraft.value = false;
      draftSavedAt.value = null;
      lastSavedData.value = null;
      return false;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      hasDraft.value = false;
      return false;
    }

    const result = SavedDraftSchema.safeParse(parsed);
    if (!result.success) {
      hasDraft.value = false;
      return false;
    }

    const {data, savedAt} = result.data;

    // Тот же критерий, что в saveDraft.
    const hasContent = Boolean(
      data.title.trim() ||
      data.description.trim() ||
      data.coverImageUrl ||
      data.ingredients.some((i) => i.name.trim()) ||
      data.steps.some((s) => s.description.trim()),
    );
    if (!hasContent) {
      hasDraft.value = false;
      return false;
    }

    hasDraft.value = true;
    draftSavedAt.value = savedAt;
    lastSavedData.value = data;
    return true;
  }

  function saveDraft(data: RecipeFormValues) {
    try {
      const hasContent = Boolean(
        data.title.trim() ||
        data.description?.trim() ||
        data.coverImageUrl ||
        data.ingredients.some((i) => i.name.trim()) ||
        data.steps.some((s) => s.description.trim()),
      );
      if (!hasContent) return;

      // Структурный клон без функций, дат и других нетранспортабельных значений.
      const cloned = JSON.parse(JSON.stringify(data)) as RecipeFormValues;
      const payload: SavedDraft = {
        data: cloned,
        savedAt: new Date().toISOString(),
      };

      localStorage.setItem(storageKey, JSON.stringify(payload));
      hasDraft.value = true;
      draftSavedAt.value = payload.savedAt;
      lastSavedData.value = cloned;
    } catch (err: unknown) {
      warnStorageOnce(err);
    }
  }

  function restoreDraft(): RecipeFormValues | null {
    if (!lastSavedData.value) {
      checkDraft();
    }
    return lastSavedData.value;
  }

  function clearDraft() {
    if (timer) clearTimeout(timer);
    try {
      localStorage.removeItem(storageKey);
    } catch (err: unknown) {
      warnStorageOnce(err);
    }
    hasDraft.value = false;
    draftSavedAt.value = null;
    lastSavedData.value = null;
  }

  // Запуск вотчера с дебаунсом
  const stopWatch = watch(
    formData,
    (newData) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        saveDraft(toValue(newData));
      }, delayMs);
    },
    {deep: true},
  );

  onUnmounted(() => {
    if (timer) clearTimeout(timer);
    stopWatch();
  });

  // Первичная проверка при инициализации
  checkDraft();

  return {
    hasDraft,
    draftSavedAt,
    restoreDraft,
    clearDraft,
    checkDraft,
  };
}
