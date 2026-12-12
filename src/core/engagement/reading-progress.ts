/** Barre de progression partagée par les modes lecture des Post et Service. */
export function initReadingProgress(): void {
  const article = document.querySelector<HTMLElement>('[data-reader-article]');
  const bar = document.querySelector<HTMLElement>('[data-reader-progress]');
  if (!article || !bar) return;

  const update = () => {
    const start = article.offsetTop;
    const range = Math.max(1, article.offsetHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, (window.scrollY - start) / range));
    bar.style.width = `${ratio * 100}%`;
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
  document.addEventListener('astro:page-load', update);
}
