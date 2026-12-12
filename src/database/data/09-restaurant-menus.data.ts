// Menus du restaurant : formules de saison et menu enfant.
const at = new Date('2026-01-07T09:00:00Z');

export default [
  {
    id: '98000000-0000-4000-8000-000000000001',
    slug: 'menu-du-jour',
    price: '35.00',
    year: 2026,
    startDate: '2026-03-09',
    endDate: '2026-10-21',
    isActive: true,
    sortOrder: 0,
    createdAt: at,
    updatedAt: at,
  },
  {
    id: '98000000-0000-4000-8000-000000000002',
    slug: 'menu-savoyard',
    price: '48.00',
    year: 2026,
    startDate: '2026-12-09',
    endDate: '2027-04-02',
    isActive: true,
    sortOrder: 1,
    createdAt: at,
    updatedAt: at,
  },
  {
    id: '98000000-0000-4000-8000-000000000003',
    slug: 'menu-enfant',
    price: '13.00',
    year: 2026,
    isActive: true,
    sortOrder: 2,
    createdAt: at,
    updatedAt: at,
  },
];
