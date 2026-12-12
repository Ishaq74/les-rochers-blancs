export interface AdminColumn {
  key: string;
  label: string;
}

export interface AdminFilter {
  param: string;
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
}

export interface AdminTableModel {
  columns: readonly AdminColumn[];
  rows: ReadonlyArray<Record<string, string>>;
  page: number;
  totalPages: number;
  basePath: string;
  search: string;
  filters: readonly AdminFilter[];
  activeFilters: Readonly<Record<string, string>>;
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

/** Modèle observable du Tableau d'administration : aucune chaîne HTML. */
export function buildAdminTableModel(model: AdminTableModel) {
  return {
    ...model,
    hasRows: model.rows.length > 0,
    hrefFor: (page: number) => adminPageHref(model.basePath, page, {
      q: model.search,
      ...model.activeFilters,
    }),
  };
}
