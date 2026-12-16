import { ref, watch, onUnmounted, toValue, type Ref } from "vue";
import type { RecipeFormValues } from "@/schemas/recipe.schema";

interface AutoSaveOptions {
  storageKey?: string;
  delayMs?: number;
}

interface SavedDraft {
  data: RecipeFormValues;
  savedAt: string;
}

export function useRecipeAutoSave(
  formData: RecipeFormValues | Ref<RecipeFormValues>,
  options: AutoSaveOptions = {},
) {
  const { storageKey = "recipe_editor_draft_new", delayMs = 800 } = options;

  const hasDraft = ref(false);
  const draftSavedAt = ref<string | null>(null);
  const lastSavedData = ref<RecipeFormValues | null>(null);

  let timer: ReturnType<typeof setTimeout> | null = null;

  function checkDraft(): boolean {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        hasDraft.value = false;
        draftSavedAt.value = null;
        lastSavedData.value = null;
        return false;
      }

      const parsed: SavedDraft = JSON.parse(raw);
      if (
        parsed?.data &&
        (parsed.data.title ||
          parsed.data.ingredients?.length > 1 ||
          parsed.data.steps?.length > 1)
      ) {
        hasDraft.value = true;
        draftSavedAt.value = parsed.savedAt;
        lastSavedData.value = parsed.data;
        return true;
      }

      hasDraft.value = false;
      return false;
    } catch {
      hasDraft.value = false;
      return false;
    }
  }

  function saveDraft(data: RecipeFormValues) {
    try {
      // Сохраняем черновик только если введены хоть какие-то данные
      const hasContent = Boolean(
        data.title.trim() ||
        data.description?.trim() ||
        data.coverImageUrl ||
        data.ingredients.some((i) => i.name.trim()) ||
        data.steps.some((s) => s.description.trim()),
      );

      if (!hasContent) return;

      const payload: SavedDraft = {
        data: JSON.parse(JSON.stringify(data)),
        savedAt: new Date().toISOString(),
      };

      localStorage.setItem(storageKey, JSON.stringify(payload));
      hasDraft.value = true;
      draftSavedAt.value = payload.savedAt;
      lastSavedData.value = payload.data;
    } catch (err) {
      console.warn(
        "Не удалось сохранить локальный черновик в localStorage:",
        err,
      );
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
      console.warn("Ошибка удаления черновика из localStorage:", err);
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
    { deep: true },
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
