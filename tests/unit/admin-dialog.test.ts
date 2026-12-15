import { describe, expect, it } from 'vitest';
import {
  DIALOG_ATTRIBUTES,
  FOCUSABLE_SELECTOR,
  isDialogOpen,
  isEscapeKey,
  isTabKey,
  nextFocusIndex,
} from '@/core/admin-dialog';

describe('admin dialog decisions', () => {
  it('declares dialog semantics without inventing labels', () => {
    expect(DIALOG_ATTRIBUTES).toEqual({ role: 'dialog', 'aria-modal': 'true' });
    expect(Object.keys(DIALOG_ATTRIBUTES)).toHaveLength(2);
  });

  it('uses existing form controls as the focusable set', () => {
    expect(FOCUSABLE_SELECTOR).toContain('button:not([disabled])');
    expect(FOCUSABLE_SELECTOR).toContain('input:not([disabled]):not([type="hidden"])');
    expect(FOCUSABLE_SELECTOR).toContain('[tabindex]:not([tabindex="-1"])');
  });

  it('reads visibility from the hidden class and hidden attribute', () => {
    expect(isDialogOpen(true)).toBe(false);
    expect(isDialogOpen(false)).toBe(true);
    expect(isDialogOpen(false, true)).toBe(false);
  });

  it('recognises Escape and Tab without matching other keys', () => {
    expect(isEscapeKey('Escape')).toBe(true);
    expect(isEscapeKey('Enter')).toBe(false);
    expect(isTabKey('Tab')).toBe(true);
    expect(isTabKey('Escape')).toBe(false);
  });

  it('loops Tab focus within the dialog', () => {
    expect(nextFocusIndex(0, 3)).toBe(1);
    expect(nextFocusIndex(2, 3)).toBe(0);
    expect(nextFocusIndex(0, 3, true)).toBe(2);
    expect(nextFocusIndex(-1, 3)).toBe(0);
    expect(nextFocusIndex(-1, 3, true)).toBe(2);
    expect(nextFocusIndex(0, 0)).toBe(-1);
  });
});
