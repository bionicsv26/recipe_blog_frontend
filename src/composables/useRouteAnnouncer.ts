import type {Router} from 'vue-router';

const ANNOUNCER_ID = 'route-announcer';
const MAIN_ID = 'main-content';
const HEADING_WAIT_MS = 3000;
const HEADING_POLL_MS = 50;

interface Heading {
  node: Element;
  text: string;
}

let announcer: HTMLElement | null = null;

function getAnnouncer(): HTMLElement {
  if (announcer?.isConnected) return announcer;

  const el = document.createElement('div');
  el.id = ANNOUNCER_ID;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
  // Скрыт визуально, но доступен скринридеру: display:none и visibility:hidden
  // исключили бы элемент из дерева доступности.
  el.style.cssText =
    'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;';
  document.body.appendChild(el);
  announcer = el;
  return el;
}

/** Повтор идентичного текста не проговаривается, поэтому регион сначала очищается. */
export function announce(message: string): void {
  const el = getAnnouncer();
  el.textContent = '';
  window.setTimeout(() => {
    el.textContent = message;
  }, 60);
}

function prepareMain(): HTMLElement | null {
  const main = document.querySelector('main');
  if (!main) return null;
  if (!main.id) main.id = MAIN_ID;
  if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
  main.style.outline = 'none';
  return main;
}

function readHeading(): Heading | null {
  const node = document.querySelector('main h1') ?? document.querySelector('h1');
  const text = node?.textContent?.trim();
  if (!node || !text) return null;
  return {node, text};
}

/**
 * Ждём заголовок новой страницы. Сравнение по узлу ловит смену компонента,
 * сравнение по тексту — повторное использование того же h1 при переходе
 * между рецептами. Без этого первый тик читал заголовок прежней страницы.
 */
function waitForHeading(previous: Heading | null): Promise<string | null> {
  return new Promise((resolve) => {
    const started = Date.now();

    const tick = () => {
      const heading = readHeading();
      const changed =
        heading !== null &&
        (previous === null || heading.node !== previous.node || heading.text !== previous.text);

      if (changed) {
        resolve(heading.text);
        return;
      }
      if (Date.now() - started >= HEADING_WAIT_MS) {
        resolve(heading?.text ?? null);
        return;
      }
      window.setTimeout(tick, HEADING_POLL_MS);
    };

    tick();
  });
}

export function installRouteAccessibility(router: Router): void {
  let navigationId = 0;

  router.afterEach((to, from) => {
    // Реагируем только на смену пути: каталог синхронизирует фильтры с query,
    // иначе фокус уводило бы из поля поиска на каждом набранном символе.
    if (to.path === from.path) return;

    const id = ++navigationId;
    const previous = readHeading();
    prepareMain()?.focus({preventScroll: true});

    void waitForHeading(previous).then((heading) => {
      if (id !== navigationId) return;
      announce(heading || document.title || 'Страница загружена');
    });
  });
}
