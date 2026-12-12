// Périodes d'ouverture saisonnières. La clé naturelle (season, year) est
// déclarée dans le manifest pour remplacer les lignes du seed historique.
const at = new Date('2026-01-07T09:00:00Z');

export default [
  {
    id: '96000000-0000-4000-8000-000000000001',
    season: 'summer' as const,
    year: 2026,
    restaurantStartDate: '2026-03-09',
    restaurantEndDate: '2026-10-21',
    hotelStartDate: '2026-07-05',
    hotelEndDate: '2026-09-01',
    isActive: true,
    sortOrder: 0,
    createdAt: at,
    updatedAt: at,
  },
  {
    id: '96000000-0000-4000-8000-000000000002',
    season: 'winter' as const,
    year: 2026,
    restaurantStartDate: '2026-12-09',
    restaurantEndDate: '2027-04-02',
    hotelStartDate: '2026-12-21',
    hotelEndDate: '2027-03-10',
    isActive: true,
    sortOrder: 1,
    createdAt: at,
    updatedAt: at,
  },
];
