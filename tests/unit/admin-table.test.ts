import { describe, expect, it } from 'vitest';
import {
  adminPageHref,
  buildAdminTableModel,
  type AdminTableDescriptor,
} from '@/core/admin-table';

interface Row {
  id: string;
  name: string;
  status: string;
}

const descriptor: AdminTableDescriptor<Row> = {
  columns: ({ lang }) => [
    { key: 'name', label: `Name (${lang})` },
    { key: 'status', label: 'Status' },
  ],
  filters: ({ result }) => [
    {
      param: 'status',
      label: 'Status',
      options: [{ value: '', label: 'All' }, ...result.items.map((item) => ({ value: item.status, label: item.status }))],
    },
  ],
  rowActions: [
    { kind: 'edit', label: 'Edit' },
    { kind: 'convert', label: 'Convert' },
    { kind: 'delete', label: 'Delete' },
  ],
  formatRow: (item) => ({ id: item.id, name: item.name, status: item.status }),
};

describe('Tableau d’administration', () => {
  it('produit un modèle complet à partir du descripteur et du résultat du loader', () => {
    const model = buildAdminTableModel({
      descriptor,
      result: {
        items: [
          { id: '1', name: 'Camille', status: 'active' },
          { id: '2', name: 'Alex', status: 'draft' },
        ],
        page: 2,
        totalPages: 4,
        total: 40,
      },
      lang: 'fr',
      basePath: '/admin/clients',
      search: 'a b',
      activeFilters: { status: 'active' },
    });

    expect(model.columns).toEqual([{ key: 'name', label: 'Name (fr)' }, { key: 'status', label: 'Status' }]);
    expect(model.rows).toEqual([
      { id: '1', name: 'Camille', status: 'active' },
      { id: '2', name: 'Alex', status: 'draft' },
    ]);
    expect(model.rowActions.map((action) => action.kind)).toEqual(['edit', 'convert', 'delete']);
    expect(model.filters[0].options.map((option) => option.value)).toEqual(['', 'active', 'draft']);
    expect(model.page).toBe(2);
    expect(model.totalPages).toBe(4);
    expect(model.rowCount).toBe(40);
    expect(model.hasRows).toBe(true);
  });

  it('garde la pagination dans l’URL et les filtres actifs', () => {
    const model = buildAdminTableModel({
      descriptor,
      result: { items: [{ id: '1', name: 'Camille', status: 'active' }], page: 2, totalPages: 4, total: 40 },
      lang: 'fr',
      basePath: '/admin/clients',
      search: 'a b',
      activeFilters: { status: 'active' },
    });

    expect(model.hrefFor(3)).toBe('/admin/clients?page=3&q=a+b&status=active');
  });

  it('signale une liste vide sans construire de lignes', () => {
    const model = buildAdminTableModel({
      descriptor,
      result: { items: [], page: 1, totalPages: 1, total: 0 },
      lang: 'fr',
      basePath: '/admin/clients',
    });

    expect(model.hasRows).toBe(false);
    expect(model.rows).toEqual([]);
    expect(model.rowActions.map((action) => action.kind)).toEqual(['edit', 'convert', 'delete']);
  });

  it('accepte une liste non paginée et des libellés propres au domaine', () => {
    const model = buildAdminTableModel({
      descriptor: {
        ...descriptor,
        labels: { empty: 'Aucune catégorie' },
      },
      result: [{ id: '1', name: 'Camille', status: 'active' }],
      lang: 'fr',
      basePath: '/admin/categories',
    });

    expect(model.page).toBe(1);
    expect(model.totalPages).toBe(1);
    expect(model.rowCount).toBe(1);
    expect(model.labels.empty).toBe('Aucune catégorie');
    expect(model.labels.actions).toBe('Actions');
  });

  it('ignore les paramètres vides', () => {
    expect(adminPageHref('/admin/clients', 1, { q: '', status: 'all' }))
      .toBe('/admin/clients?page=1&status=all');
  });
});
