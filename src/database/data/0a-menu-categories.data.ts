// Rubriques du Menu du Jour : entrées, plats, desserts.
const at = new Date('2026-01-07T09:00:00Z');
const menuId = '98000000-0000-4000-8000-000000000001';

export default [
  { id: '99000000-0000-4000-8000-000000000001', menuId, slug: 'entrees', isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '99000000-0000-4000-8000-000000000002', menuId, slug: 'plats', isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '99000000-0000-4000-8000-000000000003', menuId, slug: 'desserts', isActive: true, sortOrder: 2, createdAt: at, updatedAt: at },
];
