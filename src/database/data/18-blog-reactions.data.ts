// Réactions des visiteurs de démonstration. PK (postId, userId) :
// une seule réaction par compte et par article, comme dans atlaselle.
const ADMIN = 'a1000000-0000-4000-8000-000000000001';
const GUEST = 'a1000000-0000-4000-8000-000000000002';
const HOTEL = 'c1000000-0000-4000-8000-000000000001';
const RESTAURANT = 'c1000000-0000-4000-8000-000000000002';
const ROOMS = 'c1000000-0000-4000-8000-000000000003';
const HIKES = 'c1000000-0000-4000-8000-000000000004';
const at = new Date('2026-03-20T10:00:00Z');

export default [
  { postId: HOTEL, userId: ADMIN, reactionType: 'LOVE', createdAt: at, updatedAt: at },
  { postId: HOTEL, userId: GUEST, reactionType: 'LIKE', createdAt: at, updatedAt: at },
  { postId: RESTAURANT, userId: ADMIN, reactionType: 'FIRE', createdAt: at, updatedAt: at },
  { postId: ROOMS, userId: GUEST, reactionType: 'LOVE', createdAt: at, updatedAt: at },
  { postId: HIKES, userId: ADMIN, reactionType: 'CLAP', createdAt: at, updatedAt: at },
];
