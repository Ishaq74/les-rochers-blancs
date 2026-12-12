const at = new Date('2026-03-12T10:00:00Z');

export default [
  {
    id: 'e1000000-0000-4000-8000-000000000001',
    postId: 'c1000000-0000-4000-8000-000000000001',
    authorName: 'Marie D.',
    authorEmail: 'marie@example.test',
    content: 'Très bon séjour, la vue depuis la chambre est superbe et le petit-déjeuner est copieux.',
    moderationState: 'approved',
    createdAt: at,
  },
  {
    id: 'e1000000-0000-4000-8000-000000000002',
    postId: 'c1000000-0000-4000-8000-000000000001',
    authorName: 'Thomas L.',
    authorEmail: 'thomas@example.test',
    content: 'Le sentier des Rochers Blancs part vraiment de l’hôtel, très pratique pour une randonnée matinale.',
    moderationState: 'pending',
    createdAt: at,
  },
  {
    id: 'e1000000-0000-4000-8000-000000000003',
    postId: 'c1000000-0000-4000-8000-000000000002',
    authorName: 'Claire M.',
    authorEmail: 'claire@example.test',
    content: 'La fondue au fromage local est excellente, et la salle reste calme le soir.',
    moderationState: 'approved',
    createdAt: at,
  },
  {
    id: 'e1000000-0000-4000-8000-000000000004',
    postId: 'c1000000-0000-4000-8000-000000000004',
    authorName: 'Antoine R.',
    authorEmail: 'antoine@example.test',
    content: 'Le plan remis à la réception est clair, le belvédère sur le lac en une heure vaut le détour.',
    moderationState: 'approved',
    createdAt: at,
  },
];
