<template>
  <div class="grid grid-cols-1 gap-8 lg:grid-cols-2">
    <!-- Секция 1: Категории -->
    <section
      class="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div
        class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800"
      >
        <div>
          <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">Категории</h2>
          <p class="text-xs text-slate-500">Всего: {{ categories.length }}</p>
        </div>
      </div>

      <!-- Форма создания/редактирования категории -->
      <form
        class="flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/40"
        @submit.prevent="saveCategory"
      >
        <div class="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {{ editingCategoryId ? 'Редактировать категорию' : 'Создать новую категорию' }}
        </div>

        <div class="flex flex-col gap-2 sm:flex-row">
          <input
            v-model="categoryForm.name"
            type="text"
            placeholder="Название (например: Супы)"
            class="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            @input="handleCategoryNameInput"
          />

          <input
            v-model="categoryForm.slug"
            type="text"
            placeholder="slug (например: soups)"
            class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-orange-500 sm:w-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div v-if="categoryError" class="text-xs text-rose-500">
          {{ categoryError }}
        </div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button
            v-if="editingCategoryId"
            type="button"
            class="rounded-xl px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700"
            @click="cancelCategoryEdit"
          >
            Отмена
          </button>

          <button
            type="submit"
            :disabled="isCategorySubmitting || !categoryForm.name.trim()"
            class="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-50"
          >
            <font-awesome-icon
              v-if="isCategorySubmitting"
              :icon="['fas', 'spinner']"
              class="animate-spin"
            />
            <span>{{ editingCategoryId ? 'Обновить' : 'Добавить' }}</span>
          </button>
        </div>
      </form>

      <!-- Список категорий -->
      <div v-if="isLoadingCategories" class="flex justify-center py-8">
        <font-awesome-icon
          :icon="['fas', 'spinner']"
          class="animate-spin text-xl text-orange-600"
        />
      </div>

      <div v-else-if="categories.length === 0" class="py-8 text-center text-xs text-slate-500">
        Категории еще не добавлены.
      </div>

      <ul v-else class="divide-y divide-slate-100 dark:divide-slate-800">
        <li v-for="cat in categories" :key="cat.id" class="flex items-center justify-between py-3">
          <div class="flex flex-col">
            <span class="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {{ cat.name }}
            </span>
            <span class="text-[11px] text-slate-400 font-mono"> /{{ cat.slug }} </span>
          </div>

          <div class="flex items-center gap-1">
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Редактировать"
              @click="startEditCategory(cat)"
            >
              <font-awesome-icon :icon="['fas', 'pen']" class="text-xs" />
            </button>

            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
              title="Удалить"
              @click="removeCategory(cat.id, cat.name)"
            >
              <font-awesome-icon :icon="['fas', 'trash']" class="text-xs" />
            </button>
          </div>
        </li>
      </ul>
    </section>

    <!-- Секция 2: Теги -->
    <section
      class="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div
        class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800"
      >
        <div>
          <h2 class="text-lg font-bold text-slate-900 dark:text-slate-100">Теги</h2>
          <p class="text-xs text-slate-500">Всего: {{ tags.length }}</p>
        </div>
      </div>

      <!-- Форма создания тега -->
      <form
        class="flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/40"
        @submit.prevent="createTag"
      >
        <div class="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Создать новый тег
        </div>

        <div class="flex gap-2">
          <input
            v-model="newTagName"
            type="text"
            placeholder="Название (например: безглютеновое)"
            class="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />

          <button
            type="submit"
            :disabled="isTagSubmitting || !newTagName.trim()"
            class="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-50"
          >
            <font-awesome-icon
              v-if="isTagSubmitting"
              :icon="['fas', 'spinner']"
              class="animate-spin"
            />
            <span>Добавить</span>
          </button>
        </div>

        <div v-if="tagError" class="text-xs text-rose-500">
          {{ tagError }}
        </div>
      </form>

      <!-- Список тегов -->
      <div v-if="isLoadingTags" class="flex justify-center py-8">
        <font-awesome-icon
          :icon="['fas', 'spinner']"
          class="animate-spin text-xl text-orange-600"
        />
      </div>

      <div v-else-if="tags.length === 0" class="py-8 text-center text-xs text-slate-500">
        Теги еще не добавлены.
      </div>

      <div v-else class="flex flex-wrap gap-2">
        <span
          v-for="tag in tags"
          :key="tag.id"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          #{{ tag.name }}
          <button
            type="button"
            class="text-slate-400 transition-colors hover:text-rose-500"
            title="Удалить тег"
            @click="removeTag(tag.id, tag.name)"
          >
            <font-awesome-icon :icon="['fas', 'xmark']" class="text-[11px]" />
          </button>
        </span>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import {ref, reactive, onMounted} from 'vue';
import apiClient from '@/api/client';
import type {Category, Tag} from '@/types/recipe';
import {useConfirm} from '@/composables/useConfirm';
import {runAction} from '@/api/error-reporting';

const confirm = useConfirm();

// Состояние Категорий
const categories = ref<Category[]>([]);
const isLoadingCategories = ref(false);
const isCategorySubmitting = ref(false);
const editingCategoryId = ref<string | null>(null);
const categoryError = ref<string | null>(null);

const categoryForm = reactive({
  name: '',
  slug: '',
});

// Состояние Тегов
const tags = ref<Tag[]>([]);
const isLoadingTags = ref(false);
const isTagSubmitting = ref(false);
const newTagName = ref('');
const tagError = ref<string | null>(null);

// Транслитерация slug
function slugify(text: string): string {
  const ruMap: Record<string, string> = {
    а: 'a',
    б: 'b',
    в: 'v',
    г: 'g',
    д: 'd',
    е: 'e',
    ё: 'yo',
    ж: 'zh',
    з: 'z',
    и: 'i',
    й: 'y',
    к: 'k',
    л: 'l',
    м: 'm',
    н: 'n',
    о: 'o',
    п: 'p',
    р: 'r',
    с: 's',
    т: 't',
    у: 'u',
    ф: 'f',
    х: 'kh',
    ц: 'ts',
    ч: 'ch',
    ш: 'sh',
    щ: 'shch',
    ъ: '',
    ы: 'y',
    ь: '',
    э: 'e',
    ю: 'yu',
    я: 'ya',
  };

  return text
    .toLowerCase()
    .split('')
    .map((char) => ruMap[char] ?? char)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function handleCategoryNameInput() {
  if (!editingCategoryId.value) {
    categoryForm.slug = slugify(categoryForm.name);
  }
}

// Загрузка данных
async function fetchCategories() {
  categoryError.value = null;

  const res = await runAction(() => apiClient.get<Category[]>('/categories'), {
    fallback: 'Ошибка при загрузке категорий',
    channel: 'inline',
    loading: isLoadingCategories,
  });

  if (!res.ok) {
    categoryError.value = res.message;
    return;
  }

  const {data} = res.data;
  categories.value = data;
}

async function fetchTags() {
  const res = await runAction(() => apiClient.get<Tag[]>('/tags'), {
    fallback: 'Ошибка при загрузке тегов',
    channel: 'inline',
    loading: isLoadingTags,
  });

  if (!res.ok) {
    categoryError.value = res.message;
    return;
  }

  const {data} = res.data;
  tags.value = data;
}

// Категории: создание, редактирование, удаление
function startEditCategory(cat: Category) {
  editingCategoryId.value = cat.id;
  categoryForm.name = cat.name;
  categoryForm.slug = cat.slug;
  categoryError.value = null;
}

function cancelCategoryEdit() {
  editingCategoryId.value = null;
  categoryForm.name = '';
  categoryForm.slug = '';
  categoryError.value = null;
}

async function saveCategory() {
  categoryError.value = null;

  const editingId = editingCategoryId.value;
  const payload = {
    name: categoryForm.name.trim(),
    slug: categoryForm.slug.trim(),
  };

  const res = await runAction(
    () =>
      editingId
        ? apiClient.patch<Category>(`/categories/${editingId}`, payload)
        : apiClient.post<Category>('/categories', payload),
    {
      fallback: 'Ошибка сохранения категории',
      channel: 'inline',
      loading: isCategorySubmitting,
    },
  );

  if (!res.ok) {
    categoryError.value = res.message;
    return;
  }

  const {data: saved} = res.data;

  if (editingId) {
    const idx = categories.value.findIndex((c) => c.id === editingId);
    if (idx !== -1) categories.value[idx] = saved;
  } else {
    categories.value.push(saved);
  }

  cancelCategoryEdit();
}

async function removeCategory(id: string, name: string) {
  const confirmed = await confirm.danger({
    title: 'Удалить категорию?',
    message: `Категория «${name}» будет удалена. Связанные рецепты могут потерять привязку.`,
  });
  if (!confirmed) return;

  const res = await runAction(() => apiClient.delete(`/categories/${id}`), {
    fallback: 'Не удалось удалить отзыв',
  });
  if (!res.ok) return;

  categories.value = categories.value.filter((c) => c.id !== id);
}

// Теги: создание и удаление
async function createTag() {
  tagError.value = null;
  const cleanName = newTagName.value.trim().toLowerCase().replace(/^#/, '');
  if (!cleanName) return;

  const res = await runAction(() => apiClient.post<Tag>('/tags', {name: cleanName}), {
    fallback: 'Ошибка добавления тега',
    channel: 'inline',
    loading: isTagSubmitting,
  });

  if (!res.ok) {
    tagError.value = res.message;
    return;
  }

  const {data: created} = res.data;
  tags.value.push(created);
  newTagName.value = '';
}

async function removeTag(id: string, name: string) {
  const confirmed = await confirm.danger({
    title: 'Удалить тег?',
    message: `Тег «#${name}» будет удалён.`,
  });
  if (!confirmed) return;

  const res = await runAction(() => apiClient.delete(`/tags/${id}`), {
    fallback: 'Не удалось удалить тег',
  });
  if (!res.ok) return;

  tags.value = tags.value.filter((t) => t.id !== id);
}

onMounted(() => {
  void fetchCategories();
  void fetchTags();
});
</script>
