<script setup lang="ts">
import {nextTick, onBeforeUnmount, ref, watch} from 'vue';
import {useConfirm} from '@/composables/useConfirm';

const {state, respond} = useConfirm();

const panelRef = ref<HTMLElement | null>(null);
const cancelButtonRef = ref<HTMLButtonElement | null>(null);
const confirmButtonRef = ref<HTMLButtonElement | null>(null);

let previouslyFocused: HTMLElement | null = null;
let previousOverflow = '';
let scrollLocked = false;

function focusableElements(): HTMLElement[] {
  if (!panelRef.value) return [];
  return Array.from(
    panelRef.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

function onKeydown(event: KeyboardEvent): void {
  if (!state.value) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    respond(false);
    return;
  }

  if (event.key !== 'Tab') return;
  const focusable = focusableElements();
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!first || !last) return;

  const active = document.activeElement;
  const inside = panelRef.value?.contains(active) ?? false;

  if (event.shiftKey) {
    if (!inside || active === first) {
      event.preventDefault();
      last.focus();
    }
  } else if (!inside || active === last) {
    event.preventDefault();
    first.focus();
  }
}

async function focusDefault(): Promise<void> {
  await nextTick();
  const target = state.value?.tone === 'danger' ? cancelButtonRef.value : confirmButtonRef.value;
  target?.focus();
}

watch(
  state,
  (value, previous) => {
    if (value && !previous) {
      previouslyFocused =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      scrollLocked = true;
      document.addEventListener('keydown', onKeydown, true);
      void focusDefault();
    } else if (value && previous) {
      void focusDefault();
    } else if (!value && previous) {
      document.removeEventListener('keydown', onKeydown, true);
      if (scrollLocked) {
        document.body.style.overflow = previousOverflow;
        scrollLocked = false;
      }
      previouslyFocused?.focus();
      previouslyFocused = null;
    }
  },
  {immediate: true},
);

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown, true);
  if (scrollLocked) {
    document.body.style.overflow = previousOverflow;
    scrollLocked = false;
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition name="confirm">
      <div
        v-if="state"
        class="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center sm:p-6"
      >
        <div
          class="absolute inset-0 bg-slate-950/50 backdrop-blur-sm dark:bg-slate-950/70"
          aria-hidden="true"
          @click="respond(false)"
        />

        <div
          ref="panelRef"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          :aria-describedby="state.message ? 'confirm-dialog-message' : undefined"
          class="confirm-panel relative max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/20 dark:border-slate-700/80 dark:bg-slate-900"
        >
          <div class="flex items-start gap-4">
            <span
              class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
              :class="
                state.tone === 'danger'
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                  : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
              "
            >
              <svg
                v-if="state.tone === 'danger'"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                class="h-6 w-6"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                />
              </svg>
              <svg
                v-else
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                class="h-6 w-6"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z"
                />
              </svg>
            </span>

            <div class="min-w-0 flex-1 pt-1">
              <h2
                id="confirm-dialog-title"
                class="text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100"
              >
                {{ state.title }}
              </h2>
              <p
                v-if="state.message"
                id="confirm-dialog-message"
                class="mt-1.5 break-words text-sm leading-relaxed text-slate-500 dark:text-slate-400"
              >
                {{ state.message }}
              </p>
            </div>
          </div>

          <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              ref="cancelButtonRef"
              type="button"
              class="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/70 dark:focus-visible:ring-offset-slate-900"
              @click="respond(false)"
            >
              {{ state.cancelText }}
            </button>
            <button
              ref="confirmButtonRef"
              type="button"
              class="inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              :class="
                state.tone === 'danger'
                  ? 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500'
                  : 'bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-500'
              "
              @click="respond(true)"
            >
              {{ state.confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.confirm-enter-active,
.confirm-leave-active {
  transition: opacity 0.2s ease;
}
.confirm-enter-from,
.confirm-leave-to {
  opacity: 0;
}
.confirm-enter-active .confirm-panel {
  transition:
    transform 0.25s cubic-bezier(0.16, 1, 0.3, 1),
    opacity 0.2s ease;
}
.confirm-leave-active .confirm-panel {
  transition:
    transform 0.15s ease,
    opacity 0.15s ease;
}
.confirm-enter-from .confirm-panel {
  transform: translateY(20px) scale(0.96);
  opacity: 0;
}
.confirm-leave-to .confirm-panel {
  transform: translateY(10px) scale(0.98);
  opacity: 0;
}

.confirm-panel {
  scrollbar-width: thin;
  scrollbar-color: #10b981 transparent;
}
.confirm-panel::-webkit-scrollbar {
  width: 6px;
}
.confirm-panel::-webkit-scrollbar-track {
  background: transparent;
}
.confirm-panel::-webkit-scrollbar-thumb {
  background: #10b981;
  border-radius: 9999px;
}
.confirm-panel::-webkit-scrollbar-thumb:hover {
  background: #059669;
}

@media (prefers-reduced-motion: reduce) {
  .confirm-enter-active,
  .confirm-leave-active,
  .confirm-enter-active .confirm-panel,
  .confirm-leave-active .confirm-panel {
    transition: none;
  }
}
</style>
