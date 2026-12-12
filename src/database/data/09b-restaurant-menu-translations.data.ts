// Noms et descriptions des menus dans les quatre langues du site.
type Translation = { menuId: string; locale: string; name: string; description: string };

const rows: Translation[] = [];

function add(menuId: string, values: Record<string, [string, string]>) {
  for (const [locale, [name, description]] of Object.entries(values)) {
    rows.push({ menuId, locale, name, description });
  }
}

add('98000000-0000-4000-8000-000000000001', {
  fr: ['Menu du Jour', 'Notre menu quotidien élaboré avec les produits frais du marché'],
  en: ['Daily Menu', 'Our daily menu crafted with fresh market products'],
  ar: ['قائمة اليوم', 'قائمتنا اليومية المعدة من منتجات السوق الطازجة'],
  zh: ['每日套餐', '我们用新鲜市场产品精心制作的每日套餐'],
});
add('98000000-0000-4000-8000-000000000002', {
  fr: ['Menu Savoyard', 'Un voyage culinaire à travers les saveurs de la Savoie'],
  en: ['Savoyard Menu', 'A culinary journey through the flavors of Savoy'],
  ar: ['قائمة سافوا', 'رحلة طهوية عبر نكهات سافوا'],
  zh: ['萨瓦套餐', '萨瓦风味美食之旅'],
});
add('98000000-0000-4000-8000-000000000003', {
  fr: ['Menu Enfant', 'Un menu adapté pour les plus petits'],
  en: ["Children's Menu", 'A menu adapted for the little ones'],
  ar: ['قائمة الأطفال', 'قائمة مخصصة للصغار'],
  zh: ['儿童套餐', '为小朋友量身定制的套餐'],
});

export default rows.map((row, index) => ({
  id: `98100000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
