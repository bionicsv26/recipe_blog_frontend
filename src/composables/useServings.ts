import {computed, ref, watch} from 'vue';

export const MIN_SERVINGS = 1;
export const MAX_SERVINGS = 50;

const FRACTION_GLYPHS: ReadonlyArray<readonly [number, string]> = [
  [0.25, '¼'],
  [0.5, '½'],
  [0.75, '¾'],
];

const PIECE_UNITS =
  /^(шт\.?|штук[аи]?|pcs?\.?|pieces?|зубчик[а-яё]*|головк[а-яё]*|ломтик[а-яё]*)$/u;
const SPOON_UNITS = /(ч\.?\s*л\.?|ст\.?\s*л\.?|tsp|tbsp|ложк[а-яё]*)/u;

function clampServings(value: number): number {
  const rounded = Math.round(value);
  if (!Number.isFinite(rounded) || rounded < MIN_SERVINGS) return MIN_SERVINGS;
  return Math.min(MAX_SERVINGS, rounded);
}

/** Целое + дробь кулинарным глифом: 1.5 → «1½», 0.25 → «¼», 12500 → «12 500». */
export function formatScaledNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const whole = Math.floor(value + 1e-9);
  const frac = value - whole;
  const wholeText = whole.toLocaleString('ru-RU');
  if (frac < 0.02) return wholeText;
  for (const [fraction, glyph] of FRACTION_GLYPHS) {
    if (Math.abs(frac - fraction) < 0.02) return whole > 0 ? `${wholeText}${glyph}` : glyph;
  }
  const hundredths = Math.round(frac * 100);
  if (hundredths === 0) return wholeText;
  if (hundredths === 100) return (whole + 1).toLocaleString('ru-RU');
  return `${wholeText},${String(hundredths).padStart(2, '0').replace(/0$/, '')}`;
}

/**
 * Округление под кухонную точность: граммы и миллилитры от 100 — до 5,
 * от 10 — до целого, мелочь и ложки — до четверти, штуки — до половины.
 * Иначе ¾ от 250 г даёт 187.5 г — число, которое нечем отмерить.
 */
export function formatAmount(value: number, unit: string): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const u = unit.trim().toLowerCase();
  let rounded: number;
  if (PIECE_UNITS.test(u)) rounded = Math.max(0.5, Math.round(value * 2) / 2);
  else if (SPOON_UNITS.test(u)) rounded = Math.max(0.25, Math.round(value * 4) / 4);
  else if (value >= 100) rounded = Math.round(value / 5) * 5;
  else if (value >= 10) rounded = Math.round(value);
  else rounded = Math.max(0.25, Math.round(value * 4) / 4);
  return formatScaledNumber(rounded);
}

export function useServings(getBase: () => number) {
  const base = computed(() => clampServings(getBase()));
  const servings = ref(base.value);

  // База меняется только при загрузке или смене рецепта: выбор пользователя
  // переживает перерисовки и повторные запросы с той же базой.
  watch(base, (value) => {
    servings.value = value;
  });

  const multiplier = computed(() => servings.value / base.value);
  const isScaled = computed(() => servings.value !== base.value);

  function setServings(value: number) {
    servings.value = clampServings(value);
  }

  function scaleAmount(amount: number, unit: string): string {
    return formatAmount(amount * multiplier.value, unit);
  }

  return {base, servings, multiplier, isScaled, setServings, scaleAmount};
}
