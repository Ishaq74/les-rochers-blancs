// Photos publiques de la galerie. IDs déterministes pour les traductions
// d'alt et de légende (04b), une entrée par section et par image.
const at = new Date('2026-01-07T09:00:00Z');
const image = (n: number, sectionKey: string, imageUrl: string, sortOrder: number) => ({
  id: '93000000-0000-4000-8000-' + String(n).padStart(12, '0'),
  sectionKey,
  entityId: null,
  imageUrl,
  altText: '',
  caption: '',
  sortOrder,
  isActive: true,
  createdAt: at,
  updatedAt: at,
});

export default [
  image(1, 'hotel', '/images/fallback/room-suite.jpg', 0),
  image(2, 'hotel', '/images/fallback/season-summer.jpg', 1),
  image(3, 'hotel', '/images/fallback/season-winter.jpg', 2),
  image(4, 'restaurant', '/images/fallback/restaurant.jpg', 0),
  image(5, 'restaurant', '/images/fallback/season-summer.jpg', 1),
  image(6, 'restaurant', '/images/fallback/hero-mountain.jpg', 2),
  image(7, 'rooms', '/images/fallback/room-suite.jpg', 0),
  image(8, 'rooms', '/images/fallback/season-winter.jpg', 1),
  image(9, 'rooms', '/images/fallback/hero-mountain.jpg', 2),
];
