// Comptes de démonstration pour le journal. IDs déterministes pour les FK.
export default [
  {
    id: 'a1000000-0000-4000-8000-000000000001',
    name: 'Camille — Les Rochers Blancs',
    email: 'camille@lesrochersblancs.fr',
    emailVerified: true,
    role: 'admin',
    createdAt: new Date('2026-01-01T09:00:00Z'),
    updatedAt: new Date('2026-01-01T09:00:00Z'),
  },
  {
    id: 'a1000000-0000-4000-8000-000000000002',
    name: 'Julien',
    email: 'julien@example.test',
    emailVerified: true,
    role: 'user',
    createdAt: new Date('2026-01-01T09:00:00Z'),
    updatedAt: new Date('2026-01-01T09:00:00Z'),
  },
];
