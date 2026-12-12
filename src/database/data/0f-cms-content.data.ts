// Textes CMS de la page d'accueil (hero et à propos), dans les quatre langues.
type Translation = { sectionKey: string; fieldKey: string; locale: string; content: string };

const rows: Translation[] = [];

function add(sectionKey: string, fieldKey: string, values: Record<string, string>) {
  for (const [locale, content] of Object.entries(values)) {
    rows.push({ sectionKey, fieldKey, locale, content });
  }
}

add('hero', 'title', {
  fr: 'Les Rochers Blancs',
  en: 'Les Rochers Blancs',
  ar: 'Les Rochers Blancs',
  zh: 'Les Rochers Blancs',
});
add('hero', 'subtitle', {
  fr: 'Hôtel & Restaurant au Semnoz',
  en: 'Hotel & Restaurant at Semnoz',
  ar: 'فندق ومطعم في سيمنوز',
  zh: '塞姆诺兹酒店与餐厅',
});
add('hero', 'tagline', {
  fr: 'Un havre de paix à 1700 mètres d\'altitude au cœur des montagnes de Haute-Savoie',
  en: 'A haven of peace at 1,700 meters altitude in the heart of Haute-Savoie mountains',
  ar: 'ملاذ هادئ على ارتفاع 1700 متر في قلب جبال هوت سافوا',
  zh: '上萨瓦省山脉中心海拔1700米的宁静避风港',
});
add('about', 'description', {
  fr: 'Niché au sommet du Semnoz, Les Rochers Blancs est un refuge d\'exception où tradition et modernité se rencontrent.',
  en: 'Nestled at the summit of Semnoz, Les Rochers Blancs is an exceptional retreat where tradition and modernity meet.',
  ar: 'يقع في قمة سيمنوز، روشيه بلان هو ملاذ استثنائي حيث يلتقي التقليد والحداثة.',
  zh: '坐落于塞姆诺兹山顶，Les Rochers Blancs是传统与现代相遇的卓越避世之所。',
});

export default rows.map((row, index) => ({
  id: `9d000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
