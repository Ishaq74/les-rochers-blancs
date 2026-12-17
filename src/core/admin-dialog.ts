/**
 * Small accessibility helper for the admin overlay dialogs. The dialogs are
 * plain `<div>` elements toggled with the `hidden` class by existing inline
 * scripts; this helper adds the semantics and keyboard behaviour without
 * changing their markup or introducing new labels.
 */

export const DIALOG_ATTRIBUTES = {
  role: 'dialog',
  'aria-modal': 'true',
} as const;

export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/** Pure decisions, exported so they can be tested without a DOM. */
export function isDialogOpen(hasHiddenClass: boolean, hasHiddenAttribute = false): boolean {
  return !hasHiddenClass && !hasHiddenAttribute;
}

export function isEscapeKey(key: string): boolean {
  return key === 'Escape' || key === 'Esc';
}

export function isTabKey(key: string): boolean {
  return key === 'Tab';
}

export function nextFocusIndex(current: number, length: number, backwards = false): number {
  if (length <= 0) return -1;
  if (current < 0) return backwards ? length - 1 : 0;
  if (backwards) return current === 0 ? length - 1 : current - 1;
  return current === length - 1 ? 0 : current + 1;
}

export function focusablesIn(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    .filter((element) => element.getClientRects().length > 0 && !element.hasAttribute('hidden'));
}

const enhanced = new WeakSet<HTMLElement>();

/**
 * Enhances one dialog overlay. Returns a cleanup function. Re-calling it for
 * the same element is a no-op, which keeps repeated Astro script loads safe.
 */
export function enhanceAdminDialog(element: HTMLElement): () => void {
  if (enhanced.has(element)) return () => undefined;
  enhanced.add(element);

  for (const [name, value] of Object.entries(DIALOG_ATTRIBUTES)) {
    element.setAttribute(name, value);
  }

  let trigger: HTMLElement | null = null;
  let open = isDialogOpen(element.classList.contains('hidden'), Boolean(element.hidden));

  const close = () => element.classList.add('hidden');

  const restoreFocus = () => {
    if (trigger?.isConnected) trigger.focus();
    trigger = null;
  };

  const focusFirstControl = () => {
    focusablesIn(element)[0]?.focus();
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (!isDialogOpen(element.classList.contains('hidden'), Boolean(element.hidden))) return;

    if (isEscapeKey(event.key)) {
      event.preventDefault();
      close();
      return;
    }

    if (!isTabKey(event.key)) return;
    const focusables = focusablesIn(element);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    const current = focusables.indexOf(document.activeElement as HTMLElement);
    const next = nextFocusIndex(current, focusables.length, event.shiftKey);
    if (next < 0) return;
    event.preventDefault();
    focusables[next].focus();
  };

  document.addEventListener('keydown', onKeydown);

  const observer = new MutationObserver(() => {
    const nowOpen = isDialogOpen(element.classList.contains('hidden'), Boolean(element.hidden));
    if (nowOpen === open) return;
    open = nowOpen;
    if (open) {
      trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      focusFirstControl();
    } else {
      restoreFocus();
    }
  });
  observer.observe(element, { attributes: true, attributeFilter: ['class', 'hidden'] });

  return () => {
    observer.disconnect();
    document.removeEventListener('keydown', onKeydown);
    enhanced.delete(element);
  };
}

/** Enhances every marked overlay in a page and returns a single cleanup. */
export function enhanceAdminDialogs(root: ParentNode = document): () => void {
  const cleanups = Array.from(root.querySelectorAll<HTMLElement>('[data-admin-dialog]'))
    .map(enhanceAdminDialog);
  return () => cleanups.forEach((cleanup) => cleanup());
}
