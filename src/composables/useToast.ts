import {readonly, ref} from 'vue';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  title?: string;
  /** Время показа в мс. 0 — не скрывать автоматически. */
  duration?: number;
}

export interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  message: string;
  duration: number;
}

interface ToastTimer {
  handle: ReturnType<typeof setTimeout>;
  remaining: number;
  startedAt: number;
  paused: boolean;
}

const DEFAULT_TITLES: Record<ToastTone, string> = {
  success: 'Готово',
  error: 'Ошибка',
  warning: 'Внимание',
  info: 'Информация',
};

const DEFAULT_DURATIONS: Record<ToastTone, number> = {
  success: 4000,
  info: 4500,
  warning: 6000,
  error: 7000,
};

const MAX_VISIBLE = 4;

let nextId = 0;
const toasts = ref<ToastItem[]>([]);
const timers = new Map<number, ToastTimer>();

function clearTimer(id: number): void {
  const timer = timers.get(id);
  if (!timer) return;
  clearTimeout(timer.handle);
  timers.delete(id);
}

function dismiss(id: number): void {
  clearTimer(id);
  toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

function startTimer(id: number, ms: number): void {
  const handle = setTimeout(() => dismiss(id), ms);
  timers.set(id, {handle, remaining: ms, startedAt: Date.now(), paused: false});
}

function pause(id: number): void {
  const timer = timers.get(id);
  if (!timer || timer.paused) return;
  clearTimeout(timer.handle);
  timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
  timer.paused = true;
}

function resume(id: number): void {
  const timer = timers.get(id);
  if (!timer || !timer.paused) return;
  if (timer.remaining <= 0) {
    dismiss(id);
    return;
  }
  startTimer(id, timer.remaining);
}

function show(tone: ToastTone, message: string, options: ToastOptions = {}): number {
  const id = ++nextId;
  const duration = options.duration ?? DEFAULT_DURATIONS[tone];
  const list: ToastItem[] = [
    ...toasts.value,
    {id, tone, title: options.title ?? DEFAULT_TITLES[tone], message, duration},
  ];
  while (list.length > MAX_VISIBLE) {
    const oldest = list.shift();
    if (oldest) clearTimer(oldest.id);
  }
  toasts.value = list;
  if (duration > 0) startTimer(id, duration);
  return id;
}

function clear(): void {
  [...timers.keys()].forEach(clearTimer);
  toasts.value = [];
}

export function useToast() {
  return {
    toasts: readonly(toasts),
    success: (message: string, options?: ToastOptions) => show('success', message, options),
    error: (message: string, options?: ToastOptions) => show('error', message, options),
    warning: (message: string, options?: ToastOptions) => show('warning', message, options),
    info: (message: string, options?: ToastOptions) => show('info', message, options),
    dismiss,
    clear,
    pause,
    resume,
  };
}
