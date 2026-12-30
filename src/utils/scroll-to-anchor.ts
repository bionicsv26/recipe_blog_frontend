/**
 * Прокрутка к началу списка. Отступ под фиксированную шапку задаётся
 * классом scroll-mt-* на самом якоре, поэтому высоту навбара знать не нужно.
 */
export function scrollToListTop(el: HTMLElement | null | undefined): void {
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'});
}
