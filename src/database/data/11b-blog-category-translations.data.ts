type Translation = { categoryId: string; locale: string; name: string; description: string };

const rows: Translation[] = [];

function add(categoryId: string, values: Record<string, [string, string]>) {
  for (const [locale, [name, description]] of Object.entries(values)) {
    rows.push({ categoryId, locale, name, description });
  }
}

add('b1000000-0000-4000-8000-000000000001', {
  fr: ['Hôtel', 'Hébergement au Semnoz, près d’Annecy'],
  en: ['Hotel', 'Accommodation in the Semnoz, near Annecy'],
  ar: ['الفندق', 'إقامة في سيمونوز قرب أنسي'],
  zh: ['酒店', '塞姆诺兹住宿，靠近安纳西'],
});
add('b1000000-0000-4000-8000-000000000002', {
  fr: ['Restaurant', 'Cuisine savoyarde et produits locaux'],
  en: ['Restaurant', 'Savoyard cuisine and local produce'],
  ar: ['المطعم', 'مطبخ سافوا ومنتجات محلية'],
  zh: ['餐厅', '萨瓦风味与本地食材'],
});
add('b1000000-0000-4000-8000-000000000003', {
  fr: ['Semnoz', 'Montagne, randonnées et points de vue'],
  en: ['Semnoz', 'Mountain, hikes and viewpoints'],
  ar: ['سيمونوز', 'جبل ومسارات وإطلالات'],
  zh: ['塞姆诺兹', '山地、徒步与观景点'],
});

export default rows.map((row, index) => ({
  id: `b2000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
