import { resolveLocale } from '@/core/localized-read';

export interface PublicReadResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PublicReadOptions<TRow, TItem> {
  /** Déjà filtrées par l'appelant (SQL) ou complètes pour une recherche en mémoire. */
  rows: ReadonlyArray<TRow>;
  locale: string;
  /** Traduit une ligne dans la locale résolue ; c'est le seul endroit où le domaine apparaît. */
  toLocalized: (row: TRow, locale: string) => TItem;
  /** Recherche en mémoire, sur une requête littérale (jamais de joker SQL). */
  matches?: (item: TItem, query: string) => boolean;
  page?: number;
  limit?: number;
  search?: string;
}

function positiveInteger(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1
    ? Math.floor(value)
    : fallback;
}

/**
 * Pipeline de lecture publique : locale, recherche littérale, pagination et totaux.
 * Aucune dépendance n'est créée ici : l'appelant fournit les lignes et les adaptateurs.
 */
export function readPublic<TRow, TItem>(
  options: PublicReadOptions<TRow, TItem>,
): PublicReadResult<TItem> {
  const page = positiveInteger(options.page, 1);
  const limit = positiveInteger(options.limit, 20);
  const locale = resolveLocale(options.locale);
  const query = options.search?.trim().toLowerCase() ?? '';
  const items = options.rows.map((row) => options.toLocalized(row, locale));

  // Sans adaptateur de recherche, les lignes sont déjà préfiltrées (par SQL).
  const matched = query && options.matches
    ? items.filter((item) => options.matches!(item, query))
    : items;
  const total = matched.length;
  const offset = (page - 1) * limit;

  return {
    items: matched.slice(offset, offset + limit),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}
