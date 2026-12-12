export type ViewMode =
  | 'grid'
  | 'horizontal'
  | 'list'
  | 'table'
  | 'reader'
  | 'standard';

export interface ViewOption {
  value: string;
  label: string;
  icon: string;
}

/** Lit une préférence stockée sans jamais accepter une valeur arbitraire. */
export function viewFromCookie(
  value: string | undefined,
  allowed: readonly string[],
  fallback: string,
): string {
  return value && allowed.includes(value) ? value : fallback;
}
