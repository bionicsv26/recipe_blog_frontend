<script setup lang="ts">
import {ref} from 'vue';
import {useToast, type ToastTone} from '@/composables/useToast';

const {toasts, dismiss, pause, resume} = useToast();
const hovered = ref<Set<number>>(new Set());

const toneStyles: Record<ToastTone, {border: string; chip: string; bar: string}> = {
  success: {
    border: 'border-emerald-200/80 dark:border-emerald-900/60',
    chip: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    bar: 'bg-emerald-500',
  },
  error: {
    border: 'border-rose-200/80 dark:border-rose-900/60',
    chip: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    bar: 'bg-rose-500',
  },
  warning: {
    border: 'border-amber-200/80 dark:border-amber-900/60',
    chip: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  info: {
    border: 'border-sky-200/80 dark:border-sky-900/60',
    chip: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    bar: 'bg-sky-500',
  },
};

const toneIcons: Record<ToastTone, string> = {
  success: 'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  error: 'M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z',
  warning:
    'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z',
  info: 'M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z',
};

function onMouseEnter(id: number): void {
  hovered.value.add(id);
  pause(id);
}

function onMouseLeave(id: number): void {
  hovered.value.delete(id);
  resume(id);
}

function close(id: number): void {
  hovered.value.delete(id);
  dismiss(id);
}
</script>

<template>
  <Teleport to="body">
    <div
      role="region"
      aria-label="Уведомления"
      class="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col gap-3 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96"
    >
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          :role="toast.tone === 'error' || toast.tone === 'warning' ? 'alert' : 'status'"
          class="pointer-events-auto relative w-full overflow-hidden rounded-2xl border bg-white/95 shadow-lg shadow-slate-900/5 backdrop-blur dark:bg-slate-900/95 dark:shadow-black/40"
          :class="toneStyles[toast.tone].border"
          @mouseenter="onMouseEnter(toast.id)"
          @mouseleave="onMouseLeave(toast.id)"
        >
          <div class="flex items-start gap-3 p-4 pr-3">
            <span
              class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              :class="toneStyles[toast.tone].chip"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                class="h-5 w-5"
                aria-hidden="true"
              >
                <path stroke-linecap="round" stroke-linejoin="round" :d="toneIcons[toast.tone]" />
              </svg>
            </span>

            <div class="min-w-0 flex-1 pt-0.5">
              <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {{ toast.title }}
              </p>
              <p class="mt-0.5 break-words text-sm leading-snug text-slate-600 dark:text-slate-300">
                {{ toast.message }}
              </p>
            </div>

            <button
              type="button"
              aria-label="Закрыть уведомление"
              class="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              @click="close(toast.id)"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                class="h-4 w-4"
                aria-hidden="true"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div
            v-if="toast.duration > 0"
            class="absolute inset-x-0 bottom-0 h-1 bg-slate-100 dark:bg-slate-800"
          >
            <div
              class="toast-progress h-full origin-left"
              :class="[
                toneStyles[toast.tone].bar,
                {'toast-progress--paused': hovered.has(toast.id)},
              ]"
              :style="{animationDuration: `${toast.duration}ms`}"
            />
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active {
  transition:
    opacity 0.25s ease,
    transform 0.3s cubic-bezier(0.21, 1.02, 0.73, 1);
}
.toast-leave-active {
  position: absolute;
  left: 0;
  width: 100%;
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.97);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(28px) scale(0.97);
}
.toast-move {
  transition: transform 0.25s ease;
}

.toast-progress {
  animation-name: toast-progress;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}
.toast-progress--paused {
  animation-play-state: paused;
}
@keyframes toast-progress {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .toast-enter-active,
  .toast-leave-active,
  .toast-move {
    transition: none;
  }
  .toast-progress {
    animation: none;
  }
}
</style>
