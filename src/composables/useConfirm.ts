import {computed, ref} from 'vue';

export type ConfirmTone = 'danger' | 'primary';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: ConfirmTone;
}

export interface ConfirmState {
  id: number;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  tone: ConfirmTone;
}

interface ConfirmRequest extends ConfirmState {
  resolve: (value: boolean) => void;
}

let nextId = 0;
const current = ref<ConfirmRequest | null>(null);
const queue: ConfirmRequest[] = [];

function respond(value: boolean): void {
  const request = current.value;
  if (!request) return;
  current.value = queue.shift() ?? null;
  request.resolve(value);
}

function ask(options: ConfirmOptions): Promise<boolean> {
  const tone = options.tone ?? 'primary';
  return new Promise((resolve) => {
    const request: ConfirmRequest = {
      id: ++nextId,
      title: options.title,
      message: options.message ?? '',
      confirmText: options.confirmText ?? (tone === 'danger' ? 'Удалить' : 'Подтвердить'),
      cancelText: options.cancelText ?? 'Отмена',
      tone,
      resolve,
    };
    if (current.value) queue.push(request);
    else current.value = request;
  });
}

function danger(options: Omit<ConfirmOptions, 'tone'>): Promise<boolean> {
  return ask({...options, tone: 'danger'});
}

export function useConfirm() {
  const state = computed<ConfirmState | null>(() => {
    const request = current.value;
    if (!request) return null;
    const {id, title, message, confirmText, cancelText, tone} = request;
    return {id, title, message, confirmText, cancelText, tone};
  });

  return {state, ask, danger, respond};
}
