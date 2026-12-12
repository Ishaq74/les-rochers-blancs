// Textes alternatifs et légendes localisés. Une ligne = image x langue.
type Entry = { imageId: string; locale: string; altText: string; caption: string };

const LABELS: Record<number, Record<string, [string, string]>> = {
  1: {
    fr: ['Chambre avec vue sur les Rochers Blancs', 'Une chambre lumineuse, bois et pierre'],
    en: ['Room overlooking the Rochers Blancs cliffs', 'A bright room with wood and stone'],
    ar: ['غرفة بإطلالة على روشر بلان', 'غرفة مضيئة بتفاصيل من الخشب والحجر'],
    zh: ['可眺望 Rochers Blancs 岩壁的客房', '木石装饰的明亮客房'],
  },
  2: {
    fr: ['Terrasse en été face au massif', 'La terrasse, en été'],
    en: ['Summer terrace facing the massif', 'The terrace in summer'],
    ar: ['شرفة صيفية تواجه الجبل', 'الشرفة في الصيف'],
    zh: ['夏季面向山地的露台', '夏日露台'],
  },
  3: {
    fr: ['Massif du Semnoz enneigé', 'Le Semnoz sous la neige'],
    en: ['Snow-covered Semnoz massif', 'The Semnoz under snow'],
    ar: ['كتلة سيمونوز المغطاة بالثلوج', 'سيمونوز تحت الثلج'],
    zh: ['白雪覆盖的塞姆诺兹山地', '雪中的塞姆诺兹'],
  },
  4: {
    fr: ['Salle du restaurant aux Rochers Blancs', 'Une table au restaurant'],
    en: ['Dining room at Les Rochers Blancs', 'A table at the restaurant'],
    ar: ['قاعة مطعم روشر بلان', 'طاولة في المطعم'],
    zh: ['Les Rochers Blancs 餐厅用餐区', '餐厅的一张桌子'],
  },
  5: {
    fr: ['Produits locaux de saison', 'Les produits de saison'],
    en: ['Local seasonal produce', 'Seasonal produce'],
    ar: ['منتجات محلية موسمية', 'منتجات الموسم'],
    zh: ['本地时令食材', '时令食材'],
  },
  6: {
    fr: ['Vue sur le lac depuis le Semnoz', 'Le lac vu depuis la montagne'],
    en: ['Lake view from the Semnoz', 'The lake seen from the mountain'],
    ar: ['إطلالة على البحيرة من سيمونوز', 'البحيرة من الجبل'],
    zh: ['从塞姆诺兹眺望湖泊', '山间湖景'],
  },
  7: {
    fr: ['Suite familiale des Rochers Blancs', 'La suite familiale'],
    en: ['Family suite at Les Rochers Blancs', 'The family suite'],
    ar: ['جناح عائلي في روشر بلان', 'الجناح العائلي'],
    zh: ['Les Rochers Blancs 家庭套房', '家庭套房'],
  },
  8: {
    fr: ['Chambre double en hiver', 'Une chambre double en hiver'],
    en: ['Double room in winter', 'A double room in winter'],
    ar: ['غرفة مزدوجة شتاءً', 'غرفة مزدوجة في الشتاء'],
    zh: ['冬季双人间', '冬日双人间'],
  },
  9: {
    fr: ['Sentier des Rochers Blancs', 'Un sentier au départ de l’hôtel'],
    en: ['Rochers Blancs trail', 'A trail starting from the hotel'],
    ar: ['مسار روشر بلان', 'مسار يبدأ من الفندق'],
    zh: ['Rochers Blancs 步道', '从酒店出发的步道'],
  },
};

const imageId = (n: number) => '93000000-0000-4000-8000-' + String(n).padStart(12, '0');
const rows: Entry[] = [];
for (const [key, locales] of Object.entries(LABELS)) {
  for (const [locale, [altText, caption]] of Object.entries(locales)) {
    rows.push({ imageId: imageId(Number(key)), locale, altText, caption });
  }
}

export default rows;
