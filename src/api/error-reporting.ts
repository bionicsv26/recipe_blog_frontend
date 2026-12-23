import type {Ref} from 'vue';
import {getErrorMessage, getErrorStatus} from './error';
import {useToast} from '@/composables/useToast';

export type ErrorChannel = 'toast' | 'inline' | 'silent';

export interface ReportOptions {
  fallback: string;
  /** toast — уведомление, inline — сообщение отдаётся вызывающему, silent — только лог. */
  channel?: ErrorChannel;
  title?: string;
}

const DEDUPE_WINDOW_MS = 4000;
const recent = new Map<string, number>();

/** Один и тот же сбой не должен давать очередь одинаковых тостов. */
function isDuplicate(message: string): boolean {
  const now = Date.now();
  for (const [key, at] of recent) {
    if (now - at > DEDUPE_WINDOW_MS) recent.delete(key);
  }
  const last = recent.get(message);
  if (last !== undefined && now - last < DEDUPE_WINDOW_MS) return true;
  recent.set(message, now);
  return false;
}

/**
 * Политика канала — единственное место, где она задана.
 * 401 уже обслуживается интерсептором в client.ts (редирект на login),
 * поэтому тост поверх него был бы вторым сообщением об одном событии.
 */
function resolveChannel(
  status: ReturnType<typeof getErrorStatus>,
  requested: ErrorChannel,
): ErrorChannel {
  if (status === 401) return 'silent';
  return requested;
}

export function reportError(error: unknown, options: ReportOptions): string {
  const message = getErrorMessage(error, options.fallback);
  const channel = resolveChannel(getErrorStatus(error), options.channel ?? 'toast');

  if (import.meta.env.DEV) {
    console.error('[api]', getErrorStatus(error) ?? 'no-status', error);
  }

  if (channel === 'toast' && !isDuplicate(message)) {
    useToast().error(message, options.title ? {title: options.title} : undefined);
  }

  return message;
}

export type ActionResult<T> = {ok: true; data: T} | {ok: false; message: string};

type BusyTarget = Ref<boolean> | ((busy: boolean) => void);

function setBusy(target: BusyTarget | undefined, busy: boolean): void {
  if (!target) return;
  if (typeof target === 'function') target(busy);
  else target.value = busy;
}

export interface ActionOptions extends ReportOptions {
  /** Ref<boolean> для обычной кнопки, сеттер — для pending по id. */
  loading?: BusyTarget;
}

/**
 * Оборачивает запрос: busy-состояние, нормализация, доставка по политике.
 * Не бросает — вызывающий ветвится по res.ok, поэтому модалка при ошибке
 * остаётся открытой без отдельного rethrow.
 */
export async function runAction<T>(
  fn: () => Promise<T>,
  options: ActionOptions,
): Promise<ActionResult<T>> {
  setBusy(options.loading, true);
  try {
    return {ok: true, data: await fn()};
  } catch (error: unknown) {
    return {ok: false, message: reportError(error, options)};
  } finally {
    setBusy(options.loading, false);
  }
}
