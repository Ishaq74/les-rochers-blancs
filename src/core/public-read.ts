import { resolveLocale } from '@/core/localized-read';

export interface PublicReadResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PublicReadOptions<TRow, TItem> {
  /**
   * Charge les lignes pour la requête normalisée (trim + lowercase).
   * C'est ici que se trouve la recherche : préfiltre SQL (Post) ou lecture
   * complète suivie d'un filtre en mémoire (Service).
   */
  loadRows: (query: string) => Promise<ReadonlyArray<TRow>> | ReadonlyArray<TRow>;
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
 * Pipeline de lecture publique : chargement (recherche incluse), locale,
 * filtre en mémoire éventuel, pagination et totaux.
 * Aucune dépendance n'est créée ici : l'appelant fournit les adaptateurs.
 */
export async function readPublic<TRow, TItem>(
  options: PublicReadOptions<TRow, TItem>,
): Promise<PublicReadResult<TItem>> {
  const page = positiveInteger(options.page, 1);
  const limit = positiveInteger(options.limit, 20);
  const locale = resolveLocale(options.locale);
  const query = options.search?.trim().toLowerCase() ?? '';
  const rows = await options.loadRows(query);
  const items = rows.map((row) => options.toLocalized(row, locale));

  // L'adaptateur SQL a déjà préfiltré les lignes ; le filtre en mémoire
  // s'applique après localisation quand l'adaptateur le fournit.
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
