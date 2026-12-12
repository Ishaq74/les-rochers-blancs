const author = 'a1000000-0000-4000-8000-000000000001';
const guest = 'a1000000-0000-4000-8000-000000000002';
const at = new Date('2026-03-15T10:00:00Z');

export default [
  {
    id: 'd1000000-0000-4000-8000-000000000001',
    postId: 'c1000000-0000-4000-8000-000000000001',
    authorId: author, rating: 5,
    body: 'Une adresse fidèle au Semnoz, accueil chaleureux et cuisine de qualité.',
    moderationState: 'approved', createdAt: at, updatedAt: at,
  },
  {
    id: 'd1000000-0000-4000-8000-000000000002',
    postId: 'c1000000-0000-4000-8000-000000000001',
    authorId: guest, rating: 4,
    body: 'Chambre calme avec une belle vue, je reviendrai en hiver.',
    moderationState: 'approved', createdAt: at, updatedAt: at,
  },
  {
    id: 'd1000000-0000-4000-8000-000000000003',
    postId: 'c1000000-0000-4000-8000-000000000002',
    authorId: author, rating: 5,
    body: 'La carte courte et les produits locaux donnent une vraie cuisine de montagne.',
    moderationState: 'approved', createdAt: at, updatedAt: at,
  },
  {
    id: 'd1000000-0000-4000-8000-000000000004',
    postId: 'c1000000-0000-4000-8000-000000000003',
    authorId: guest, rating: 4,
    body: 'Literie confortable et vue dégagée sur les Rochers Blancs.',
    moderationState: 'approved', createdAt: at, updatedAt: at,
  },
  {
    id: 'd1000000-0000-4000-8000-000000000005',
    postId: 'c1000000-0000-4000-8000-000000000004',
    authorId: author, rating: 5,
    body: 'Trois itinéraires clairement décrits, départ sans voiture, idéal pour une matinée.',
    moderationState: 'approved', createdAt: at, updatedAt: at,
  },
];
