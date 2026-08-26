<script
    setup
    lang="ts"
>
import {ref, computed, onMounted, onUnmounted} from 'vue';

interface Props {
  coverImage?: string | null;
  additionalImages?: string[];
  title?: string;
}

const props = withDefaults(defineProps<Props>(), {
  coverImage: null,
  additionalImages: () => [],
  title: 'Изображение блюда',
});

// Собираем все изображения в один плоский массив
const allImages = computed(() => {
  const images: string[] = [];
  if (props.coverImage) {
    images.push(props.coverImage);
  }
  if (props.additionalImages?.length) {
    images.push(...props.additionalImages);
  }
  return images;
});

const activeIndex = ref(0);
const isLightboxOpen = ref(false);
const failedImages = ref<Record<number, boolean>>({});

const currentImage = computed(() => allImages.value[activeIndex.value] || null);

function selectImage(index: number) {
  activeIndex.value = index;
}

function prevImage() {
  if (allImages.value.length <= 1) return;
  activeIndex.value = (activeIndex.value - 1 + allImages.value.length) % allImages.value.length;
}

function nextImage() {
  if (allImages.value.length <= 1) return;
  activeIndex.value = (activeIndex.value + 1) % allImages.value.length;
}

function handleKeydown(e: KeyboardEvent) {
  if (!isLightboxOpen.value) return;
  if (e.key === 'ArrowLeft') prevImage();
  if (e.key === 'ArrowRight') nextImage();
  if (e.key === 'Escape') isLightboxOpen.value = false;
}

function handleImageError(index: number) {
  failedImages.value[index] = true;
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- 1. Главный экран отображения фото -->
    <div
        class="group relative aspect-[16/9] w-full overflow-hidden rounded-3xl bg-slate-100 shadow-sm dark:bg-slate-800"
    >
      <img
          v-if="currentImage && !failedImages[activeIndex]"
          :src="currentImage"
          :alt="`${title} - фото ${activeIndex + 1}`"
          class="h-full w-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          @click="isLightboxOpen = true"
          @error="handleImageError(activeIndex)"
      />

      <!-- Fallback заглушка при отсутствии фото -->
      <div
          v-else
          class="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 dark:from-slate-800 dark:to-slate-900 dark:text-slate-600"
      >
        <font-awesome-icon
            icon="utensils"
            class="text-5xl"
        />
        <span class="text-sm font-medium">Фото рецепта отсутствует</span>
      </div>

      <!-- Кнопки навигации влево / вправо -->
      <template v-if="allImages.length > 1">
        <button
            type="button"
            aria-label="Предыдущее фото"
            class="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-all hover:bg-black/70 focus:outline-none"
            @click.stop="prevImage"
        >
          <font-awesome-icon
              icon="chevron-left"
              class="text-sm"
          />
        </button>

        <button
            type="button"
            aria-label="Следующее фото"
            class="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-all hover:bg-black/70 focus:outline-none"
            @click.stop="nextImage"
        >
          <font-awesome-icon
              icon="chevron-right"
              class="text-sm"
          />
        </button>
      </template>

      <!-- Бейдж счетчика фото и кнопка полноэкранного режима -->
      <div
          v-if="allImages.length > 0"
          class="absolute bottom-4 right-4 flex items-center gap-2"
      >
        <div class="rounded-xl bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
          <font-awesome-icon
              icon="camera"
              class="mr-1.5"
          />
          <span>{{ activeIndex + 1 }} / {{ allImages.length }}</span>
        </div>
        <button
            type="button"
            aria-label="Открыть во весь экран"
            class="flex h-8 w-8 items-center justify-center rounded-xl bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/80 focus:outline-none"
            @click="isLightboxOpen = true"
        >
          <font-awesome-icon
              icon="expand"
              class="text-xs"
          />
        </button>
      </div>
    </div>

    <!-- 2. Лента миниатюр (Thumbnails) -->
    <div
        v-if="allImages.length > 1"
        class="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800"
    >
      <button
          v-for="(img, idx) in allImages"
          :key="idx"
          type="button"
          :aria-label="`Выбрать фото ${idx + 1}`"
          class="relative aspect-[16/10] h-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all focus:outline-none sm:h-20"
          :class="
          activeIndex === idx
            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
            : 'border-transparent opacity-60 hover:opacity-100'
        "
          @click="selectImage(idx)"
      >
        <img
            v-if="!failedImages[idx]"
            :src="img"
            :alt="`Миниатюра ${idx + 1}`"
            class="h-full w-full object-cover"
            @error="handleImageError(idx)"
        />
        <span
            v-else
            class="flex h-full w-full items-center justify-center bg-slate-200 text-slate-400 dark:bg-slate-800"
        >
  <font-awesome-icon
      icon="image"
      class="text-sm"
  />
</span>
      </button>
    </div>

    <!-- 3. Полноэкранный просмотр (Lightbox Modal) -->
    <Teleport to="body">
      <div
          v-if="isLightboxOpen && currentImage"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          @click="isLightboxOpen = false"
      >
        <!-- Кнопка закрытия -->
        <button
            type="button"
            class="absolute right-6 top-6 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none"
            aria-label="Закрыть полноэкранный режим"
            @click="isLightboxOpen = false"
        >
          <font-awesome-icon
              icon="xmark"
              class="text-xl"
          />
        </button>

        <!-- Стрелки навигации в лайтбоксе -->
        <template v-if="allImages.length > 1">
          <button
              type="button"
              class="absolute left-6 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none"
              aria-label="Предыдущее фото"
              @click.stop="prevImage"
          >
            <font-awesome-icon
                icon="chevron-left"
                class="text-lg"
            />
          </button>

          <button
              type="button"
              class="absolute right-6 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none"
              aria-label="Следующее фото"
              @click.stop="nextImage"
          >
            <font-awesome-icon
                icon="chevron-right"
                class="text-lg"
            />
          </button>
        </template>

        <!-- Полноразмерное изображение -->
        <div
            class="relative max-h-[90vh] max-w-[90vw]"
            @click.stop
        >
          <img
              :src="currentImage"
              :alt="title"
              class="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
          <div class="mt-3 text-center text-sm font-medium text-white/80">
            {{ activeIndex + 1 }} / {{ allImages.length }}
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>