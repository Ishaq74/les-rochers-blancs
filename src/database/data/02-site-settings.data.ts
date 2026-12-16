// Réglages publics utilisés par le journal et le CTA de réservation.
const now = new Date('2026-01-01T09:00:00Z');

// Sources des valeurs légales ci-dessous : INSEE/RNE via societe.com et
// lesrochersblancs.com, consultés le 2026-12-16. Le propriétaire du site doit
// confirmer ces valeurs avant la mise en ligne ; aucune conformité légale
// n'est certifiée ici.
export default [
  { id: 'f1000000-0000-4000-8000-000000000001', settingKey: 'brand_name', settingValue: 'Les Rochers Blancs', settingType: 'text', category: 'general', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000002', settingKey: 'contact_email', settingValue: 'contact@lesrochersblancs.fr', settingType: 'email', category: 'contact', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000003', settingKey: 'booking_url', settingValue: 'https://secure.reservit.com/fo/booking/2/476581', settingType: 'url', category: 'booking', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000004', settingKey: 'legal_company_form', settingValue: 'Société à responsabilité limitée (SARL)', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000005', settingKey: 'legal_siret', settingValue: '331 676 205 00015', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000006', settingKey: 'legal_vat', settingValue: 'FR08 331676205', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000007', settingKey: 'legal_rcs', settingValue: '331 676 205 R.C.S. Annecy', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000008', settingKey: 'legal_publishing_director', settingValue: 'Clarisse Perrier', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000009', settingKey: 'legal_host_name', settingValue: '1&1 IONOS', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000010', settingKey: 'legal_host_address', settingValue: '7 Place de la Gare, 57200 Sarreguemines, France', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000011', settingKey: 'legal_host_phone', settingValue: '+33 9 70 80 89 11', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000012', settingKey: 'legal_host_website', settingValue: 'https://www.ionos.fr', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000013', settingKey: 'legal_photo_credits', settingValue: 'Les Rochers Blancs', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000014', settingKey: 'legal_mediator', settingValue: 'Association des Médiateurs Européens (AME CONSO), 11 Place Dauphine, 75001 Paris — www.mediationconso-ame.com', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000015', settingKey: 'contact_address', settingValue: 'Semnoz, 74000 Annecy, Haute-Savoie, France', settingType: 'text', category: 'contact', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000016', settingKey: 'contact_phone', settingValue: '+33 4 50 01 23 60', settingType: 'text', category: 'contact', updatedAt: now },
];
