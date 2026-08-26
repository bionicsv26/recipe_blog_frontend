<script
    setup
    lang="ts"
>
import {ref, reactive, onMounted, computed} from 'vue';
import {useRoute, useRouter} from 'vue-router';
import apiClient from '@/api/client';
import {recipesApi} from '@/api/recipes.api';
import {
  validateRecipeForm,
  type RecipeFormValues
} from '@/schemas/recipe.schema';
import type {Category, Tag} from '@/types/recipe';
import RecipePreviewModal from '@/components/recipes/RecipePreviewModal.vue';
import {useRecipeAutoSave} from '@/composables/useRecipeAutoSave';

const route = useRoute();
const router = useRouter();

const isEditMode = computed(() => !!route.params.slug);
const pageTitle = computed(() => (isEditMode.value ? 'Редактирование рецепта' : 'Новый рецепт'));

// Справочники
const categories = ref<Category[]>([]);
const availableTags = ref<Tag[]>([]);
const tagInput = ref('');

// Состояния загрузки и модалок
const isPageLoading = ref(false);
const isSubmitting = ref(false);
const isUploadingCover = ref(false);
const uploadingStepIndex = ref<number | null>(null);
const isPreviewOpen = ref(false);
const isBannerVisible = ref(false);

// Форма
const form = reactive<RecipeFormValues>({
  title: '',
  description: '',
  prepTime: 15,
  cookTime: 30,
  servings: 4,
  difficulty: 'MEDIUM',
  coverImageUrl: '',
  categoryIds: [],
  tags: [],
  ingredients: [
    {name: '', amount: 100, unit: 'г'},
  ],
  steps: [
    {stepNumber: 1, description: '', imageUrl: ''},
  ],
});

const errors = ref<Record<string, string>>({});
const serverError = ref<string | null>(null);

// Ключ для localStorage и автосохранение
const storageKey = computed(() =>
    isEditMode.value ? `recipe_draft_${route.params.slug}` : 'recipe_draft_new',
);

const {hasDraft, restoreDraft, clearDraft} = useRecipeAutoSave(form, {
  storageKey: storageKey.value,
  delayMs: 800,
});

onMounted(async () => {
  isPageLoading.value = true;
  try {
    const [catsRes, tagsRes] = await Promise.all([
      apiClient.get<Category[]>('/categories'),
      apiClient.get<Tag[]>('/tags'),
    ]);
    categories.value = catsRes.data;
    availableTags.value = tagsRes.data;

    if (isEditMode.value) {
      const slug = route.params.slug as string;
      const data = await recipesApi.getRecipeBySlug(slug);

      form.title = data.title;
      form.description = data.description || '';
      form.prepTime = data.prepTime;
      form.cookTime = data.cookTime;
      form.servings = data.servings;
      form.difficulty = data.difficulty;
      form.coverImageUrl = data.coverImageUrl || '';
      form.categoryIds = data.categories?.map((c) => c.id) || [];
      form.tags = data.tags?.map((t) => t.name) || [];
      form.ingredients = data.ingredients?.length
          ? data.ingredients.map((i) => ({
            name: i.name,
            amount: i.amount,
            unit: i.unit
          }))
          : [{name: '', amount: 100, unit: 'г'}];
      form.steps = data.steps?.length
          ? data.steps.map((s, idx) => ({
            stepNumber: idx + 1,
            description: s.description,
            imageUrl: s.imageUrl || ''
          }))
          : [{stepNumber: 1, description: '', imageUrl: ''}];
    } else if (hasDraft.value) {
      isBannerVisible.value = true;
    }
  } catch (err: any) {
    serverError.value = err.response?.data?.message || 'Не удалось загрузить данные';
  } finally {
    isPageLoading.value = false;
  }
});

// Восстановление и сброс черновика
function applyRestoredDraft() {
  const saved = restoreDraft();
  if (saved) {
    Object.assign(form, saved);
  }
  isBannerVisible.value = false;
}

function discardDraft() {
  clearDraft();
  isBannerVisible.value = false;
}

// Управление ингредиентами
function addIngredient() {
  form.ingredients.push({name: '', amount: 100, unit: 'г'});
}

function removeIngredient(index: number) {
  if (form.ingredients.length > 1) {
    form.ingredients.splice(index, 1);
  }
}

function moveIngredient(index: number, direction: 'up' | 'down') {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= form.ingredients.length) return;

  const [moved] = form.ingredients.splice(index, 1);
  form.ingredients.splice(targetIndex, 0, moved);
}

// Управление шагами
function addStep() {
  form.steps.push({
    stepNumber: form.steps.length + 1,
    description: '',
    imageUrl: '',
  });
}

function removeStep(index: number) {
  if (form.steps.length > 1) {
    form.steps.splice(index, 1);
    reindexSteps();
  }
}

function moveStep(index: number, direction: 'up' | 'down') {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= form.steps.length) return;

  const [moved] = form.steps.splice(index, 1);
  form.steps.splice(targetIndex, 0, moved);
  reindexSteps();
}

function reindexSteps() {
  form.steps.forEach((s, idx) => {
    s.stepNumber = idx + 1;
  });
}

// Управление тегами
function addTag() {
  const clean = tagInput.value.trim().toLowerCase();
  if (clean && !form.tags.includes(clean) && form.tags.length < 10) {
    form.tags.push(clean);
    tagInput.value = '';
  }
}

function removeTag(tagToRemove: string) {
  form.tags = form.tags.filter((t) => t !== tagToRemove);
}

// Загрузка изображений в MinIO
async function handleCoverUpload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('file', file);

  isUploadingCover.value = true;
  try {
    const res = await apiClient.post<{
      url: string
    }>('/upload/image', formData, {
      headers: {'Content-Type': 'multipart/form-data'},
    });
    form.coverImageUrl = res.data.url;
  } catch (err: any) {
    alert(err.response?.data?.message || 'Ошибка загрузки обложки');
  } finally {
    isUploadingCover.value = false;
  }
}

async function handleStepImageUpload(event: Event, stepIndex: number) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('file', file);

  uploadingStepIndex.value = stepIndex;
  try {
    const res = await apiClient.post<{
      url: string
    }>('/upload/image', formData, {
      headers: {'Content-Type': 'multipart/form-data'},
    });
    form.steps[stepIndex].imageUrl = res.data.url;
  } catch (err: any) {
    alert(err.response?.data?.message || 'Ошибка загрузки фото шага');
  } finally {
    uploadingStepIndex.value = null;
  }
}

// Сохранение и публикация
async function handleSubmit(isDraft = false) {
  serverError.value = null;

  const validation = validateRecipeForm(form);
  if (!validation.success) {
    errors.value = validation.errors || {};
    window.scrollTo({top: 0, behavior: 'smooth'});
    return;
  }

  errors.value = {};
  isSubmitting.value = true;

  try {
    const payload = {
      ...validation.data,
      status: isDraft ? 'DRAFT' : 'PUBLISHED',
    };

    if (isEditMode.value) {
      const slug = route.params.slug as string;
      const updated = await apiClient.patch(`/recipes/${slug}`, payload);
      clearDraft();
      router.push(`/recipes/${updated.data.slug}`);
    } else {
      const created = await apiClient.post('/recipes', payload);
      clearDraft();
      router.push(`/recipes/${created.data.slug}`);
    }
  } catch (err: any) {
    serverError.value = err.response?.data?.message || 'Ошибка при сохранении рецепта';
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 py-8 dark:bg-slate-950">
    <div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">

      <!-- Заголовок страницы -->
      <div class="mb-8 flex items-center justify-between border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-slate-100">
            {{ pageTitle }}
          </h1>
          <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Заполните ингредиенты, время и пошаговые инструкции
          </p>
        </div>
      </div>

      <!-- Баннер восстановления черновика из localStorage -->
      <div
          v-if="isBannerVisible"
          class="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/60 dark:bg-amber-950/40"
      >
        <div class="flex items-center gap-3">
          <font-awesome-icon
              :icon="['fas', 'clock-rotate-left']"
              class="text-lg text-amber-600 dark:text-amber-400"
          />
          <div>
            <div class="text-xs font-bold text-amber-900 dark:text-amber-100">
              Найден несохраненный локальный черновик
            </div>
            <div class="text-[11px] text-amber-700 dark:text-amber-300">
              Хотите восстановить ранее заполненные данные рецепта?
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
              type="button"
              class="rounded-xl px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/50"
              @click="discardDraft"
          >
            Удалить черновик
          </button>
          <button
              type="button"
              class="rounded-xl bg-amber-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              @click="applyRestoredDraft"
          >
            Восстановить
          </button>
        </div>
      </div>

      <!-- Сообщение об ошибке сервера -->
      <div
          v-if="serverError"
          class="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        <font-awesome-icon
            :icon="['fas', 'triangle-exclamation']"
            class="mr-2"
        />
        {{ serverError }}
      </div>

      <!-- Скелетон загрузки данных -->
      <div
          v-if="isPageLoading"
          class="flex flex-col gap-6 animate-pulse"
      >
        <div class="h-64 rounded-3xl bg-slate-200 dark:bg-slate-800"></div>
        <div class="h-96 rounded-3xl bg-slate-200 dark:bg-slate-800"></div>
      </div>

      <!-- Основная форма -->
      <form
          v-else
          @submit.prevent="handleSubmit(false)"
          class="flex flex-col gap-8"
      >

        <!-- 1. Основная информация и обложка -->
        <section class="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">
            Основная информация
          </h2>

          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-bold uppercase text-slate-500">Название
              блюда *
            </label>
            <input
                v-model="form.title"
                type="text"
                placeholder="Например: Домашняя лазанья с соусом бешамель"
                class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                :class="{ 'border-rose-500': errors.title }"
            />
            <span
                v-if="errors.title"
                class="text-xs text-rose-500"
            >{{ errors.title }}</span>
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-xs font-bold uppercase text-slate-500">Описание
            </label>
            <textarea
                v-model="form.description"
                rows="3"
                placeholder="Кратко расскажите об истории блюда или его вкусе..."
                class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                :class="{ 'border-rose-500': errors.description }"
            ></textarea>
            <span
                v-if="errors.description"
                class="text-xs text-rose-500"
            >{{ errors.description }}</span>
          </div>

          <!-- Обложка рецепта (MinIO) -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-bold uppercase text-slate-500">Главное
              фото блюда
            </label>

            <div
                v-if="form.coverImageUrl"
                class="relative aspect-[16/9] w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
            >
              <img
                  :src="form.coverImageUrl"
                  alt="Обложка"
                  class="h-full w-full object-cover"
              />
              <button
                  type="button"
                  class="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
                  @click="form.coverImageUrl = ''"
              >
                <font-awesome-icon
                    :icon="['fas', 'trash']"
                    class="text-xs"
                />
              </button>
            </div>

            <label
                v-else
                class="flex max-w-md cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 p-6 text-slate-500 transition-colors hover:border-orange-500 hover:bg-orange-50/20 dark:border-slate-700 dark:text-slate-400"
            >
              <font-awesome-icon
                  :icon="isUploadingCover ? ['fas', 'spinner'] : ['fas', 'cloud-arrow-up']"
                  class="text-2xl"
                  :class="{ 'animate-spin': isUploadingCover }"
              />
              <span class="text-xs font-medium">Загрузить обложку (JPG, PNG, WEBP)</span>
              <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="handleCoverUpload"
              />
            </label>
            <span
                v-if="errors.coverImageUrl"
                class="text-xs text-rose-500"
            >{{ errors.coverImageUrl }}</span>
          </div>

          <!-- Время, порции, сложность -->
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-bold uppercase text-slate-500">
                Подготовка (мин)
              </label>
              <input
                  v-model.number="form.prepTime"
                  type="number"
                  min="0"
                  class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <span
                  v-if="errors.prepTime"
                  class="text-xs text-rose-500"
              >{{ errors.prepTime }}</span>
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-bold uppercase text-slate-500">Готовка
                (мин) *
              </label>
              <input
                  v-model.number="form.cookTime"
                  type="number"
                  min="1"
                  class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <span
                  v-if="errors.cookTime"
                  class="text-xs text-rose-500"
              >{{ errors.cookTime }}</span>
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-bold uppercase text-slate-500">Порции
                *
              </label>
              <input
                  v-model.number="form.servings"
                  type="number"
                  min="1"
                  class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <span
                  v-if="errors.servings"
                  class="text-xs text-rose-500"
              >{{ errors.servings }}</span>
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-bold uppercase text-slate-500">
                Сложность *
              </label>
              <select
                  v-model="form.difficulty"
                  class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="EASY">Легко</option>
                <option value="MEDIUM">Средне</option>
                <option value="HARD">Сложно</option>
              </select>
            </div>
          </div>

          <!-- Категории -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-bold uppercase text-slate-500">Категории
              *
            </label>
            <div class="flex flex-wrap gap-2">
              <label
                  v-for="cat in categories"
                  :key="cat.id"
                  class="flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
                  :class="
                  form.categoryIds.includes(cat.id)
                    ? 'border-orange-500 bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                "
              >
                <input
                    v-model="form.categoryIds"
                    type="checkbox"
                    :value="cat.id"
                    class="hidden"
                />
                <span>{{ cat.name }}</span>
              </label>
            </div>
            <span
                v-if="errors.categoryIds"
                class="text-xs text-rose-500"
            >{{ errors.categoryIds }}</span>
          </div>

          <!-- Теги -->
          <div class="flex flex-col gap-2">
            <label class="text-xs font-bold uppercase text-slate-500">Теги
            </label>
            <div class="flex items-center gap-2">
              <input
                  v-model="tagInput"
                  type="text"
                  placeholder="Добавить тег (нажмите Enter)"
                  class="max-w-xs rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  @keydown.enter.prevent="addTag"
              />
              <button
                  type="button"
                  class="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  @click="addTag"
              >
                Добавить
              </button>
            </div>
            <div
                v-if="form.tags.length > 0"
                class="flex flex-wrap gap-1.5 pt-1"
            >
              <span
                  v-for="t in form.tags"
                  :key="t"
                  class="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                #{{ t }}
                <button
                    type="button"
                    @click="removeTag(t)"
                >
                  <font-awesome-icon
                      :icon="['fas', 'xmark']"
                      class="text-[10px] hover:text-rose-500"
                  />
                </button>
              </span>
            </div>
          </div>
        </section>

        <!-- 2. Динамический список ингредиентов с сортировкой -->
        <section class="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">
              Ингредиенты *
            </h2>
            <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-600 hover:bg-orange-100 dark:bg-orange-950/50 dark:text-orange-300"
                @click="addIngredient"
            >
              <font-awesome-icon :icon="['fas', 'plus']" />
              <span>Добавить ингредиент</span>
            </button>
          </div>

          <span
              v-if="errors.ingredients"
              class="text-xs text-rose-500"
          >{{ errors.ingredients }}</span>

          <div class="flex flex-col gap-3">
            <div
                v-for="(ing, idx) in form.ingredients"
                :key="idx"
                class="flex items-start gap-2"
            >
              <!-- Кнопки сортировки ингредиентов -->
              <div class="flex flex-col gap-0.5 pt-0.5">
                <button
                    type="button"
                    :disabled="idx === 0"
                    class="flex h-4 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-20 dark:hover:bg-slate-700"
                    title="Переместить выше"
                    @click="moveIngredient(idx, 'up')"
                >
                  <font-awesome-icon
                      :icon="['fas', 'chevron-up']"
                      class="text-[9px]"
                  />
                </button>
                <button
                    type="button"
                    :disabled="idx === form.ingredients.length - 1"
                    class="flex h-4 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-20 dark:hover:bg-slate-700"
                    title="Переместить ниже"
                    @click="moveIngredient(idx, 'down')"
                >
                  <font-awesome-icon
                      :icon="['fas', 'chevron-down']"
                      class="text-[9px]"
                  />
                </button>
              </div>

              <div class="flex flex-1 flex-col gap-1">
                <input
                    v-model="ing.name"
                    type="text"
                    placeholder="Название (например: Мука пшеничная)"
                    class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    :class="{ 'border-rose-500': errors[`ingredients.${idx}.name`] }"
                />
                <span
                    v-if="errors[`ingredients.${idx}.name`]"
                    class="text-[10px] text-rose-500"
                >
                  {{ errors[`ingredients.${idx}.name`] }}
                </span>
              </div>

              <div class="flex w-24 flex-col gap-1">
                <input
                    v-model.number="ing.amount"
                    type="number"
                    placeholder="Кол-во"
                    class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    :class="{ 'border-rose-500': errors[`ingredients.${idx}.amount`] }"
                />
                <span
                    v-if="errors[`ingredients.${idx}.amount`]"
                    class="text-[10px] text-rose-500"
                >
                  {{ errors[`ingredients.${idx}.amount`] }}
                </span>
              </div>

              <div class="flex w-24 flex-col gap-1">
                <input
                    v-model="ing.unit"
                    type="text"
                    placeholder="Ед. (г, мл, шт)"
                    class="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    :class="{ 'border-rose-500': errors[`ingredients.${idx}.unit`] }"
                />
                <span
                    v-if="errors[`ingredients.${idx}.unit`]"
                    class="text-[10px] text-rose-500"
                >
                  {{ errors[`ingredients.${idx}.unit`] }}
                </span>
              </div>

              <button
                  type="button"
                  :disabled="form.ingredients.length <= 1"
                  class="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-rose-500 disabled:opacity-30 dark:hover:bg-slate-800"
                  @click="removeIngredient(idx)"
              >
                <font-awesome-icon
                    :icon="['fas', 'trash']"
                    class="text-xs"
                />
              </button>
            </div>
          </div>
        </section>

        <!-- 3. Пошаговые инструкции с сортировкой и фото -->
        <section class="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">
              Шаги приготовления *
            </h2>
            <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-600 hover:bg-orange-100 dark:bg-orange-950/50 dark:text-orange-300"
                @click="addStep"
            >
              <font-awesome-icon :icon="['fas', 'plus']" />
              <span>Добавить шаг</span>
            </button>
          </div>

          <span
              v-if="errors.steps"
              class="text-xs text-rose-500"
          >{{ errors.steps }}</span>

          <div class="flex flex-col gap-6">
            <div
                v-for="(step, sIdx) in form.steps"
                :key="sIdx"
                class="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50/50 p-4 sm:flex-row dark:border-slate-800 dark:bg-slate-800/30"
            >
              <!-- Номер шага и кнопки сортировки -->
              <div class="flex items-center gap-2 sm:flex-col sm:justify-start">
                <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-600 font-bold text-xs text-white">
                  {{ step.stepNumber }}
                </div>

                <div class="flex gap-1 sm:flex-col sm:gap-0.5">
                  <button
                      type="button"
                      :disabled="sIdx === 0"
                      class="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-20 dark:hover:bg-slate-700"
                      title="Шаг выше"
                      @click="moveStep(sIdx, 'up')"
                  >
                    <font-awesome-icon
                        :icon="['fas', 'chevron-up']"
                        class="text-[9px]"
                    />
                  </button>
                  <button
                      type="button"
                      :disabled="sIdx === form.steps.length - 1"
                      class="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-20 dark:hover:bg-slate-700"
                      title="Шаг ниже"
                      @click="moveStep(sIdx, 'down')"
                  >
                    <font-awesome-icon
                        :icon="['fas', 'chevron-down']"
                        class="text-[9px]"
                    />
                  </button>
                </div>
              </div>

              <!-- Описание и фото шага -->
              <div class="flex flex-1 flex-col gap-3">
                <textarea
                    v-model="step.description"
                    rows="3"
                    placeholder="Опишите процесс на этом этапе..."
                    class="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    :class="{ 'border-rose-500': errors[`steps.${sIdx}.description`] }"
                ></textarea>
                <span
                    v-if="errors[`steps.${sIdx}.description`]"
                    class="text-[10px] text-rose-500"
                >
                  {{ errors[`steps.${sIdx}.description`] }}
                </span>

                <div class="flex items-center gap-3">
                  <div
                      v-if="step.imageUrl"
                      class="relative h-16 w-24 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <img
                        :src="step.imageUrl"
                        alt="Шаг"
                        class="h-full w-full object-cover"
                    />
                    <button
                        type="button"
                        class="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                        @click="step.imageUrl = ''"
                    >
                      <font-awesome-icon
                          :icon="['fas', 'xmark']"
                          class="text-[10px]"
                      />
                    </button>
                  </div>

                  <label
                      v-else
                      class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <font-awesome-icon
                        :icon="uploadingStepIndex === sIdx ? ['fas', 'spinner'] : ['fas', 'camera']"
                        :class="{ 'animate-spin': uploadingStepIndex === sIdx }"
                    />
                    <span>Прикрепить фото</span>
                    <input
                        type="file"
                        accept="image/*"
                        class="hidden"
                        @change="handleStepImageUpload($event, sIdx)"
                    />
                  </label>
                </div>
              </div>

              <button
                  type="button"
                  :disabled="form.steps.length <= 1"
                  class="self-start rounded-lg p-2 text-slate-400 hover:text-rose-500 disabled:opacity-30"
                  @click="removeStep(sIdx)"
              >
                <font-awesome-icon
                    :icon="['fas', 'trash']"
                    class="text-xs"
                />
              </button>
            </div>
          </div>
        </section>

        <!-- Кнопки действий -->
        <div class="flex items-center justify-between border-t border-slate-200 pt-6 dark:border-slate-800">
          <button
              type="button"
              class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              @click="isPreviewOpen = true"
          >
            <font-awesome-icon :icon="['fas', 'eye']" />
            <span>Предпросмотр</span>
          </button>

          <div class="flex items-center gap-3">
            <button
                type="button"
                :disabled="isSubmitting"
                class="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                @click="handleSubmit(true)"
            >
              Сохранить в черновик
            </button>

            <button
                type="submit"
                :disabled="isSubmitting"
                class="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-orange-700 disabled:opacity-50"
            >
              <font-awesome-icon
                  v-if="isSubmitting"
                  :icon="['fas', 'spinner']"
                  class="animate-spin"
              />
              <span>{{
                  isEditMode ? 'Сохранить изменения' : 'Опубликовать рецепт'
                }}</span>
            </button>
          </div>
        </div>

      </form>

      <!-- Модальное окно предпросмотра -->
      <RecipePreviewModal
          :is-open="isPreviewOpen"
          :form="form"
          :categories-list="categories"
          @close="isPreviewOpen = false"
          @publish="() => { isPreviewOpen = false; handleSubmit(false); }"
      />

    </div>
  </div>
</template>