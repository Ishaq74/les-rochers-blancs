// Noms des rubriques du menu dans les quatre langues du site.
type Translation = { categoryId: string; locale: string; name: string };

const rows: Translation[] = [];

function add(categoryId: string, values: Record<string, string>) {
  for (const [locale, name] of Object.entries(values)) {
    rows.push({ categoryId, locale, name });
  }
}

add('99000000-0000-4000-8000-000000000001', {
  fr: 'Entrées',
  en: 'Starters',
  ar: 'المقبلات',
  zh: '前菜',
});
add('99000000-0000-4000-8000-000000000002', {
  fr: 'Plats',
  en: 'Main Courses',
  ar: 'الأطباق الرئيسية',
  zh: '主菜',
});
add('99000000-0000-4000-8000-000000000003', {
  fr: 'Desserts',
  en: 'Desserts',
  ar: 'الحلويات',
  zh: '甜点',
});

// Rubriques du Menu Savoyard.
add('99000000-0000-4000-8000-000000000004', {
  fr: 'Entrées',
  en: 'Starters',
  ar: 'المقبلات',
  zh: '前菜',
});
add('99000000-0000-4000-8000-000000000005', {
  fr: 'Plats',
  en: 'Main Courses',
  ar: 'الأطباق الرئيسية',
  zh: '主菜',
});
add('99000000-0000-4000-8000-000000000006', {
  fr: 'Desserts',
  en: 'Desserts',
  ar: 'الحلويات',
  zh: '甜点',
});

export default rows.map((row, index) => ({
  id: `99100000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
