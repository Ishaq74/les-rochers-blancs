// Prestations publiques de l'établissement. Les slugs reprennent ceux du seed
// historique : le runner remplace ces lignes par ID déterministe lors du seed.
const at = new Date('2026-01-06T09:00:00Z');

export default [
  { id: '91000000-0000-4000-8000-000000000001', slug: 'ski', icon: 'mdi:ski', imageUrl: '/images/fallback/season-winter.jpg', isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '91000000-0000-4000-8000-000000000002', slug: 'randonnee', icon: 'mdi:walk', imageUrl: '/images/fallback/hero-mountain.jpg', isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '91000000-0000-4000-8000-000000000003', slug: 'vtt', icon: 'mdi:bike', imageUrl: '/images/fallback/season-summer.jpg', isActive: true, sortOrder: 2, createdAt: at, updatedAt: at },
  { id: '91000000-0000-4000-8000-000000000004', slug: 'seminaire', icon: 'mdi:presentation', imageUrl: '/images/fallback/room-suite.jpg', isActive: true, sortOrder: 3, createdAt: at, updatedAt: at },
];
