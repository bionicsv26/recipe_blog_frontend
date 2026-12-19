import {ref, watch, onUnmounted, toValue, type Ref} from 'vue';
import {DraftEnvelopeSchema, type DraftEnvelope} from '@/schemas/draft.schema';
import type {RecipeFormValues} from '@/schemas/recipe.schema';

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

  function checkDraft(): boolean {
    const raw = localStorage.getItem(storageKey);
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

    const envelope = DraftEnvelopeSchema.safeParse(parsed);
    if (!envelope.success) {
      hasDraft.value = false;
      return false;
    }

    // data внутри валидируем только как объект с нужными полями.
    // Строгая схема рецепта здесь избыточна: частично введённая форма —
    // нормальное состояние для черновика.
    const data = envelope.data.data;
    if (!data || typeof data !== 'object') {
      hasDraft.value = false;
      return false;
    }

    const d = data as {
      title?: string;
      ingredients?: {name?: string}[];
      steps?: {description?: string}[];
    };
    const hasContent =
      Boolean(d.title) || (d.ingredients?.length ?? 0) > 1 || (d.steps?.length ?? 0) > 1;
    if (!hasContent) {
      hasDraft.value = false;
      return false;
    }

    hasDraft.value = true;
    draftSavedAt.value = envelope.data.savedAt;
    lastSavedData.value = data as RecipeFormValues;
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
      // Это локальный черновик, не API-запрос — строгой типизации клона не нужно.
      const cloned = JSON.parse(JSON.stringify(data)) as RecipeFormValues;
      const payload: DraftEnvelope = {
        data: cloned,
        savedAt: new Date().toISOString(),
      };

      localStorage.setItem(storageKey, JSON.stringify(payload));
      hasDraft.value = true;
      draftSavedAt.value = payload.savedAt;
      lastSavedData.value = cloned;
    } catch (err) {
      console.warn('Не удалось сохранить локальный черновик в localStorage:', err);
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
    } catch (err) {
      console.warn('Ошибка удаления черновика из localStorage:', err);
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
