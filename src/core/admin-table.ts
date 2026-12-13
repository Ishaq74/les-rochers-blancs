import { getTranslation } from '@/core/catalogue';
import type { Locale } from '@/core/i18n';

export interface AdminColumn {
  key: string;
  label: string;
}

export interface AdminFilter {
  param: string;
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
}

/** Une action de ligne : le `kind` est transmis tel quel à l'événement métier. */
export interface AdminRowAction {
  kind: string;
  label: string;
}

export interface AdminTableLabels {
  actions?: string;
  empty?: string;
}

export interface AdminTableModel {
  columns: readonly AdminColumn[];
  rows: ReadonlyArray<Record<string, string>>;
  rowActions: readonly AdminRowAction[];
  page: number;
  totalPages: number;
  basePath: string;
  search: string;
  filters: readonly AdminFilter[];
  activeFilters: Readonly<Record<string, string>>;
  rowCount: number;
  labels: { actions: string; empty: string };
  hasRows: boolean;
  hrefFor: (page: number) => string;
}

export interface AdminListResult<TItem> {
  items: readonly TItem[];
  total: number;
  page: number;
  totalPages: number;
}

export interface AdminTableContext<TResult> {
  lang: Locale;
  result: TResult;
}

/** Une partie du descripteur peut dépendre de la locale ou du résultat du loader. */
export type AdminTablePart<T, TResult> = T | ((context: AdminTableContext<TResult>) => T);

/**
 * Descripteur de domaine : tout ce qui décrit la liste, y compris la
 * transformation des entités en cellules, vit dans le module propriétaire.
 */
export interface AdminTableDescriptor<
  TItem,
  TResult extends AdminListResult<TItem> = AdminListResult<TItem>,
> {
  columns: AdminTablePart<readonly AdminColumn[], TResult>;
  filters?: AdminTablePart<readonly AdminFilter[], TResult>;
  rowActions?: AdminTablePart<readonly AdminRowAction[], TResult>;
  labels?: AdminTablePart<AdminTableLabels, TResult>;
  formatRow: (item: TItem, context: AdminTableContext<TResult>) => Record<string, string>;
}

export interface AdminTableRequest<TItem, TResult extends AdminListResult<TItem>> {
  descriptor: AdminTableDescriptor<TItem, TResult>;
  result: TResult | readonly TItem[];
  lang: Locale;
  basePath: string;
  search?: string;
  activeFilters?: Readonly<Record<string, string>>;
  /** Surcharges pour les listes secondaires qui partagent la pagination de la liste principale. */
  rowCount?: number;
  page?: number;
  totalPages?: number;
}

export function adminPageHref(
  basePath: string,
  page: number,
  params: Readonly<Record<string, string>> = {},
): string {
  const query = new URLSearchParams();
  query.set('page', String(page));
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  return `${basePath}?${query.toString()}`;
}

/** Une liste non paginée est un résultat d'une seule page. */
export function adminListResult<TItem>(
  result: AdminListResult<TItem> | readonly TItem[],
): AdminListResult<TItem> {
  if (Array.isArray(result as unknown[])) {
    const items = result as readonly TItem[];
    return { items, total: items.length, page: 1, totalPages: 1 };
  }
  return result as AdminListResult<TItem>;
}

function resolvePart<T, TResult>(
  part: AdminTablePart<T, TResult> | undefined,
  context: AdminTableContext<TResult>,
): T | undefined {
  return typeof part === 'function'
    ? (part as (value: AdminTableContext<TResult>) => T)(context)
    : part;
}

/** Modèle observable complet : la page fournit le descripteur et le résultat, l'UI ne fait que le rendre. */
export function buildAdminTableModel<TItem, TResult extends AdminListResult<TItem>>(
  request: AdminTableRequest<TItem, TResult>,
): AdminTableModel {
  const { descriptor, lang, basePath, search = '', activeFilters = {} } = request;
  const result = adminListResult(request.result);
  const context: AdminTableContext<TResult> = { lang, result: result as TResult };
  const rows = result.items.map((item) => descriptor.formatRow(item, context));
  const labels = resolvePart(descriptor.labels, context) ?? {};

  return {
    columns: resolvePart(descriptor.columns, context) ?? [],
    rows,
    rowActions: resolvePart(descriptor.rowActions, context) ?? [],
    filters: resolvePart(descriptor.filters, context) ?? [],
    labels: {
      actions: labels.actions ?? getTranslation('common.actions', lang),
      empty: labels.empty ?? getTranslation('common.noResults', lang),
    },
    page: request.page ?? result.page,
    totalPages: request.totalPages ?? result.totalPages,
    basePath,
    search,
    activeFilters,
    rowCount: request.rowCount ?? result.total,
    hasRows: rows.length > 0,
    hrefFor: (page: number) => adminPageHref(basePath, page, { q: search, ...activeFilters }),
  };
}
