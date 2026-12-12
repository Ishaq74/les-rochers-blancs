import { describe, expect, it } from 'vitest';
import { adminPageHref, buildAdminTableModel } from '@/core/admin-table';

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'status', label: 'Status' },
];

describe('Tableau d’administration', () => {
  it('expose un modèle sans markup et garde la pagination dans l’URL', () => {
    const model = buildAdminTableModel({
      columns,
      rows: [{ name: 'Camille', status: 'active' }],
      page: 2,
      totalPages: 4,
      basePath: '/admin/clients',
      search: 'a b',
      filters: [],
      activeFilters: { status: 'active' },
    });

    expect(model.hasRows).toBe(true);
    expect(model.rows[0]).toEqual({ name: 'Camille', status: 'active' });
    expect(model.hrefFor(3)).toBe('/admin/clients?page=3&q=a+b&status=active');
  });

  it('signale une liste vide sans construire de lignes', () => {
    const model = buildAdminTableModel({
      columns, rows: [], page: 1, totalPages: 1, basePath: '/admin/clients',
      search: '', filters: [], activeFilters: {},
    });

    expect(model.hasRows).toBe(false);
    expect(model.rows).toEqual([]);
  });

  it('ignore les paramètres vides', () => {
    expect(adminPageHref('/admin/clients', 1, { q: '', status: 'all' }))
      .toBe('/admin/clients?page=1&status=all');
  });
});
