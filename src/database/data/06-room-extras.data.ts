// Options tarifaires (petit déjeuner, pensions, suppléments, taxe de séjour).
const at = new Date('2026-01-07T09:00:00Z');

export default [
  { id: '95000000-0000-4000-8000-000000000001', slug: 'breakfast', price: '14.00', isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '95000000-0000-4000-8000-000000000002', slug: 'half-board', price: '88.00', isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '95000000-0000-4000-8000-000000000003', slug: 'half-board-child', price: '44.00', isActive: true, sortOrder: 2, createdAt: at, updatedAt: at },
  { id: '95000000-0000-4000-8000-000000000004', slug: 'full-board', price: '112.00', isActive: true, sortOrder: 3, createdAt: at, updatedAt: at },
  { id: '95000000-0000-4000-8000-000000000005', slug: 'single-supplement', price: '35.00', isActive: true, sortOrder: 4, createdAt: at, updatedAt: at },
  { id: '95000000-0000-4000-8000-000000000006', slug: 'full-board-child', price: '56.00', isActive: true, sortOrder: 5, createdAt: at, updatedAt: at },
  { id: '95000000-0000-4000-8000-000000000007', slug: 'tourist-tax', price: '0.85', isActive: true, sortOrder: 6, createdAt: at, updatedAt: at },
];
