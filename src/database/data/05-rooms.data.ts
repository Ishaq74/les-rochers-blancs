// Chambres de l'établissement, reprises du seed historique (slug + tarifs).
const at = new Date('2026-01-07T09:00:00Z');

export default [
  { id: '94000000-0000-4000-8000-000000000001', slug: 'single', roomType: 'single' as const, capacity: 1, pricePerNight: '88.00', isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '94000000-0000-4000-8000-000000000002', slug: 'double-1-bed', roomType: 'double' as const, capacity: 2, pricePerNight: '98.00', isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '94000000-0000-4000-8000-000000000003', slug: 'double-2-beds', roomType: 'twin' as const, capacity: 2, pricePerNight: '108.00', isActive: true, sortOrder: 2, createdAt: at, updatedAt: at },
  { id: '94000000-0000-4000-8000-000000000004', slug: 'triple', roomType: 'triple' as const, capacity: 3, pricePerNight: '125.00', isActive: true, sortOrder: 3, createdAt: at, updatedAt: at },
  { id: '94000000-0000-4000-8000-000000000005', slug: 'quad', roomType: 'quad' as const, capacity: 4, pricePerNight: '140.00', isActive: true, sortOrder: 4, createdAt: at, updatedAt: at },
  { id: '94000000-0000-4000-8000-000000000006', slug: 'five', roomType: 'five' as const, capacity: 5, pricePerNight: '155.00', isActive: true, sortOrder: 5, createdAt: at, updatedAt: at },
];
