// Réglages publics utilisés par le journal et le CTA de réservation.
const now = new Date('2026-01-01T09:00:00Z');

export default [
  { id: 'f1000000-0000-4000-8000-000000000001', settingKey: 'brand_name', settingValue: 'Les Rochers Blancs', settingType: 'text', category: 'general', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000002', settingKey: 'contact_email', settingValue: 'contact@lesrochersblancs.fr', settingType: 'email', category: 'contact', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000003', settingKey: 'booking_url', settingValue: 'https://secure.reservit.com/fo/booking/2/476581', settingType: 'url', category: 'booking', updatedAt: now },
  // Jetons {{legal_*}} / {{contact_*}} de la page légale : créés vides pour
  // que l'autocomplétion et l'aperçu de l'éditeur les proposent immédiatement.
  { id: 'f1000000-0000-4000-8000-000000000004', settingKey: 'legal_company_form', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000005', settingKey: 'legal_siret', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000006', settingKey: 'legal_vat', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000007', settingKey: 'legal_rcs', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000008', settingKey: 'legal_publishing_director', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000009', settingKey: 'legal_host_name', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000010', settingKey: 'legal_host_address', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000011', settingKey: 'legal_host_phone', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000012', settingKey: 'legal_host_website', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000013', settingKey: 'legal_photo_credits', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000014', settingKey: 'legal_mediator', settingValue: '', settingType: 'text', category: 'legal', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000015', settingKey: 'contact_address', settingValue: 'Semnoz, 74000 Annecy, Haute-Savoie, France', settingType: 'text', category: 'contact', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000016', settingKey: 'contact_phone', settingValue: '', settingType: 'text', category: 'contact', updatedAt: now },
];
