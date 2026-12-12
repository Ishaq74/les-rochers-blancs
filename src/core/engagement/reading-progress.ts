/**
 * Shared progress wiring for the domain-neutral reading shell.
 *
 * Both Post and Service readers render the same shell, so the scroll binding
 * lives here once. Re-initialisation is safe: a new shell after a view
 * transition gets a fresh bar, and the document listener is installed once.
 */

const ARTICLE = '[data-reader-article]';
const BAR = '[data-reader-progress]';
const BOUND = 'data-progress-bound';
const DOCUMENT_BOUND = 'data-reading-progress-bound';

function updateProgress(article: HTMLElement, bar: HTMLElement): void {
  const start = article.offsetTop;
  const range = Math.max(1, article.offsetHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, (window.scrollY - start) / range));
  bar.style.width = `${ratio * 100}%`;
}

/** Idempotent per shell: bind the bar rendered in the current document. */
export function initReadingProgress(): void {
  const article = document.querySelector<HTMLElement>(ARTICLE);
  const bar = document.querySelector<HTMLElement>(BAR);
  if (!article || !bar) return;

  if (bar.getAttribute(BOUND) === 'true') {
    updateProgress(article, bar);
    return;
  }
  bar.setAttribute(BOUND, 'true');

  const update = () => updateProgress(article, bar);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

/** Install the binding now and rebind after Astro view transitions. */
export function bindReadingProgress(): void {
  initReadingProgress();
  if (document.documentElement.getAttribute(DOCUMENT_BOUND) === 'true') return;
  document.documentElement.setAttribute(DOCUMENT_BOUND, 'true');
  document.addEventListener('astro:page-load', initReadingProgress);
}
