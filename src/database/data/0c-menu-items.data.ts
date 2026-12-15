// Plats du Menu du Jour, classés par rubrique (entrées, plats, desserts).
const at = new Date('2026-01-07T09:00:00Z');
const entrees = '99000000-0000-4000-8000-000000000001';
const plats = '99000000-0000-4000-8000-000000000002';
const desserts = '99000000-0000-4000-8000-000000000003';
const image = (photo: string) => `https://images.unsplash.com/photo-${photo}?w=600&h=400&fit=crop`;

// Plats du Menu Savoyard (menu actif).
const savoyardEntrees = '99000000-0000-4000-8000-000000000004';
const savoyardPlats = '99000000-0000-4000-8000-000000000005';
const savoyardDesserts = '99000000-0000-4000-8000-000000000006';

export default [
  { id: '9a000000-0000-4000-8000-000000000001', categoryId: entrees, slug: 'soupe-crozets', price: '12.00', imageUrl: image('1547592166-23ac45744acd'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000002', categoryId: entrees, slug: 'salade-montagnarde', price: '14.00', imageUrl: image('1512621776951-a57141f2eefd'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000003', categoryId: entrees, slug: 'terrine-campagne', price: '13.00', imageUrl: image('1608039829572-26b9cdb3b6a1'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 2, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000004', categoryId: plats, slug: 'tartiflette', price: '22.00', imageUrl: image('1624726175512-19b9baf9fbd1'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: true, isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000005', categoryId: plats, slug: 'filet-omble', price: '28.00', imageUrl: image('1467003909585-2f8a72700288'), isVegetarian: false, isVegan: false, isGlutenFree: true, isSignature: false, isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000006', categoryId: plats, slug: 'fondue-savoyarde', price: '24.00', imageUrl: image('1529692236671-f1f6cf9683ba'), isVegetarian: true, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 2, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000007', categoryId: plats, slug: 'diots-polenta', price: '20.00', imageUrl: image('1544025162-d76694265947'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 3, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000008', categoryId: desserts, slug: 'tarte-myrtilles', price: '10.00', imageUrl: image('1464305795204-6f5bbfc7fb81'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000009', categoryId: desserts, slug: 'gateau-noix', price: '10.00', imageUrl: image('1578985545062-69928b1d9587'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-00000000000a', categoryId: desserts, slug: 'creme-brulee-gentiane', price: '11.00', imageUrl: image('1470124182917-cc6e71b22ecc'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: true, isActive: true, sortOrder: 2, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-00000000000b', categoryId: savoyardEntrees, slug: 'salade-reblochon-chaud', price: '14.00', imageUrl: image('1512621776951-a57141f2eefd'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-00000000000c', categoryId: savoyardEntrees, slug: 'tourin-savoyard', price: '13.00', imageUrl: image('1547592166-23ac45744acd'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-00000000000d', categoryId: savoyardPlats, slug: 'fondue-savoyard-menu', price: '25.00', imageUrl: image('1529692236671-f1f6cf9683ba'), isVegetarian: true, isVegan: false, isGlutenFree: false, isSignature: true, isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-00000000000e', categoryId: savoyardPlats, slug: 'raclette-savoie', price: '24.00', imageUrl: image('1608039829572-26b9cdb3b6a1'), isVegetarian: true, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-00000000000f', categoryId: savoyardPlats, slug: 'tartiflette-reblochon', price: '23.00', imageUrl: image('1624726175512-19b9baf9fbd1'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 2, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000010', categoryId: savoyardPlats, slug: 'diots-vin-blanc', price: '22.00', imageUrl: image('1544025162-d76694265947'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 3, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000011', categoryId: savoyardDesserts, slug: 'gateau-de-savoie', price: '9.00', imageUrl: image('1578985545062-69928b1d9587'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: true, isActive: true, sortOrder: 0, createdAt: at, updatedAt: at },
  { id: '9a000000-0000-4000-8000-000000000012', categoryId: savoyardDesserts, slug: 'tarte-pommes-semnoz', price: '10.00', imageUrl: image('1464305795204-6f5bbfc7fb81'), isVegetarian: false, isVegan: false, isGlutenFree: false, isSignature: false, isActive: true, sortOrder: 1, createdAt: at, updatedAt: at },
];
