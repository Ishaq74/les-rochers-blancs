// Réglages publics utilisés par le journal et le CTA de réservation.
const now = new Date('2026-01-01T09:00:00Z');

export default [
  { id: 'f1000000-0000-4000-8000-000000000001', settingKey: 'brand_name', settingValue: 'Les Rochers Blancs', settingType: 'text', category: 'general', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000002', settingKey: 'contact_email', settingValue: 'contact@lesrochersblancs.fr', settingType: 'email', category: 'contact', updatedAt: now },
  { id: 'f1000000-0000-4000-8000-000000000003', settingKey: 'booking_url', settingValue: 'https://secure.reservit.com/fo/booking/2/476581', settingType: 'url', category: 'booking', updatedAt: now },
];
