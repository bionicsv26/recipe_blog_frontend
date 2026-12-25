/**
 * Русские формы множественного числа: 1 рецепт, 2 рецепта, 5 рецептов.
 * Порядок форм: [одна, несколько, много].
 */
export function pluralize(count: number, forms: [string, string, string]): string {
  const value = Math.abs(Math.trunc(count));
  const mod10 = value % 10;
  const mod100 = value % 100;

  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export function recipesLabel(count: number): string {
  return pluralize(count, ['рецепт', 'рецепта', 'рецептов']);
}
