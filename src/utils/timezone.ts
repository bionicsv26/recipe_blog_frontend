/** Смещение в минутах для API: UTC минус локальное, для Москвы -180. */
export function currentTzOffset(): number {
  return new Date().getTimezoneOffset();
}

/** Подпись пояса для интерфейса: UTC+3, UTC−5:30. */
export function tzLabel(): string {
  const minutes = -currentTzOffset();
  const sign = minutes >= 0 ? '+' : '−';
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const rest = abs % 60;
  return rest === 0 ? `UTC${sign}${hours}` : `UTC${sign}${hours}:${String(rest).padStart(2, '0')}`;
}
