// Libellés des options tarifaires dans les quatre langues du site.
type Translation = { extraId: string; locale: string; label: string };

const rows: Translation[] = [];

function add(extraId: string, values: Record<string, string>) {
  for (const [locale, label] of Object.entries(values)) {
    rows.push({ extraId, locale, label });
  }
}

add('95000000-0000-4000-8000-000000000001', {
  fr: 'Petit déjeuner : buffet 14 €',
  en: 'Breakfast: buffet €14',
  ar: 'فطور: بوفيه 14 يورو',
  zh: '早餐：自助餐 14欧元',
});
add('95000000-0000-4000-8000-000000000002', {
  fr: 'Demi-pension : 88 € minimum 3 jours — prix par jour et par personne',
  en: 'Half board: €88 minimum 3 days — price per day per person',
  ar: 'نصف إقامة: 88 يورو الحد الأدنى 3 أيام — السعر لليوم للشخص',
  zh: '半膳：88欧元 最少3天 — 每人每天价格',
});
add('95000000-0000-4000-8000-000000000003', {
  fr: 'Enfant 2 à 5 ans : 44 €, de 5 à 10 ans : 56 €',
  en: 'Child 2 to 5 years: €44, 5 to 10 years: €56',
  ar: 'طفل من 2 إلى 5 سنوات: 44 يورو، من 5 إلى 10 سنوات: 56 يورو',
  zh: '2至5岁儿童：44欧元，5至10岁：56欧元',
});
add('95000000-0000-4000-8000-000000000004', {
  fr: 'Pension complète : 112 € minimum 3 jours — prix par jour et par personne',
  en: 'Full board: €112 minimum 3 days — price per day per person',
  ar: 'إقامة كاملة: 112 يورو الحد الأدنى 3 أيام — السعر لليوم للشخص',
  zh: '全膳：112欧元 最少3天 — 每人每天价格',
});
add('95000000-0000-4000-8000-000000000005', {
  fr: 'Supplément chambre individuelle : 35 €',
  en: 'Single room supplement: €35',
  ar: 'تكملة غرفة فردية: 35 يورو',
  zh: '单人房补充：35欧元',
});
add('95000000-0000-4000-8000-000000000006', {
  fr: 'Enfant de 2 à 5 ans : 56 €, de 5 à 10 ans : 68 €',
  en: 'Child 2 to 5 years: €56, 5 to 10 years: €68',
  ar: 'طفل من 2 إلى 5 سنوات: 56 يورو، من 5 إلى 10 سنوات: 68 يورو',
  zh: '2至5岁儿童：56欧元，5至10岁：68欧元',
});
add('95000000-0000-4000-8000-000000000007', {
  fr: 'Taxe de séjour : 0,85 € (+18 ans) — Supplément chien : 5 €/jour',
  en: 'Tourist tax: €0.85 (+18 years) — Dog supplement: €5/day',
  ar: 'ضريبة الإقامة: 0.85 يورو (+18 سنة) — تكملة كلب: 5 يورو/يوم',
  zh: '旅游税：0.85欧元（18岁以上）— 宠物犬补充：5欧元/天',
});

export default rows.map((row, index) => ({
  id: `95100000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
