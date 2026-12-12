export interface ReactionResult {
  active: boolean;
  count: number;
}

export type ReactionToggle = (
  type: string,
) => Promise<{ data?: ReactionResult | null; error?: unknown }>;

// Le DOM porte l'état (aria-pressed, data-count) : un seul rendu possible,
// côté serveur comme côté client. Le binding ne touche aucune classe.
export function bindReactionButtons(root: HTMLElement, toggle: ReactionToggle): void {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-reaction]'));
  if (buttons.length === 0) return;

  let active = buttons.find((button) => button.getAttribute('aria-pressed') === 'true')
    ?.dataset.reaction ?? null;

  const paint = () => {
    for (const button of buttons) {
      const selected = button.dataset.reaction === active;
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
      const label = button.querySelector('bdi');
      if (label) label.textContent = String(Number(button.dataset.count ?? 0));
    }
  };

  for (const button of buttons) {
    button.addEventListener('click', async () => {
      const type = button.dataset.reaction;
      if (!type) return;
      const previous = active;
      const { data, error } = await toggle(type);
      if (error || !data) return;

      active = data.active ? type : null;
      for (const candidate of buttons) {
        const key = candidate.dataset.reaction;
        if (key === type) candidate.dataset.count = String(data.count);
        else if (key === previous && data.active && previous) {
          candidate.dataset.count = String(Math.max(0, Number(candidate.dataset.count ?? 0) - 1));
        }
      }
      paint();
    });
  }
}
