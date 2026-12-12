// Noms et descriptions des plats dans les quatre langues du site.
type Translation = { itemId: string; locale: string; name: string; description: string };

const rows: Translation[] = [];

function add(itemId: string, values: Record<string, [string, string]>) {
  for (const [locale, [name, description]] of Object.entries(values)) {
    rows.push({ itemId, locale, name, description });
  }
}

add('9a000000-0000-4000-8000-000000000001', {
  fr: ['Soupe de crozets au Beaufort', 'Soupe traditionnelle savoyarde aux crozets et fromage Beaufort'],
  en: ['Crozet soup with Beaufort cheese', 'Traditional Savoyard soup with crozets and Beaufort cheese'],
  ar: ['شوربة كروزيه بجبنة بوفور', 'شوربة سافوا التقليدية مع كروزيه وجبنة بوفور'],
  zh: ['博福特奶酪意面汤', '传统萨瓦意面博福特奶酪汤'],
});
add('9a000000-0000-4000-8000-000000000002', {
  fr: ['Salade Montagnarde', 'Salade verte, reblochon, noix, lardons et croûtons'],
  en: ['Mountain Salad', 'Green salad, reblochon, walnuts, bacon and croutons'],
  ar: ['سلطة الجبل', 'سلطة خضراء، ريبلوشون، جوز، لاردون وخبز محمص'],
  zh: ['山区沙拉', '绿色沙拉、瑞布罗申奶酪、核桃、培根和面包丁'],
});
add('9a000000-0000-4000-8000-000000000003', {
  fr: ['Terrine de campagne maison', 'Terrine maison servie avec cornichons et pain de campagne'],
  en: ['Homemade country terrine', 'Homemade terrine served with pickles and country bread'],
  ar: ['تيرين ريفي منزلي', 'تيرين منزلي يقدم مع مخللات وخبز ريفي'],
  zh: ['自制乡村肉酱', '自制肉酱配酸黄瓜和乡村面包'],
});
add('9a000000-0000-4000-8000-000000000004', {
  fr: ['Tartiflette au Reblochon', 'La tartiflette traditionnelle au reblochon fermier'],
  en: ['Tartiflette with Reblochon', 'Traditional tartiflette with farm reblochon cheese'],
  ar: ['تارتيفليت بالريبلوشون', 'تارتيفليت تقليدية بجبنة ريبلوشون المزرعة'],
  zh: ['瑞布罗申奶酪土豆焗', '传统农场瑞布罗申奶酪焗土豆'],
});
add('9a000000-0000-4000-8000-000000000005', {
  fr: ['Filet d\'omble chevalier du lac', 'Omble chevalier du lac d\'Annecy, beurre blanc et légumes de saison'],
  en: ['Lake Arctic char fillet', 'Lake Annecy Arctic char, white butter sauce and seasonal vegetables'],
  ar: ['فيليه سمك السلمون المرقط', 'سمك من بحيرة أنسي، صلصة الزبدة البيضاء وخضروات الموسم'],
  zh: ['湖鲑鱼排', '安纳西湖鲑鱼，白黄油汁配时令蔬菜'],
});
add('9a000000-0000-4000-8000-000000000006', {
  fr: ['Fondue Savoyarde', 'Mélange de Beaufort, Comté et Emmental servi avec pain frais'],
  en: ['Savoyard Fondue', 'Blend of Beaufort, Comté and Emmental served with fresh bread'],
  ar: ['فوندو سافوا', 'مزيج من بوفور وكومتيه وإيمنتال يقدم مع خبز طازج'],
  zh: ['萨瓦奶酪火锅', '博福特、孔泰和埃蒙塔尔奶酪混合，配新鲜面包'],
});
add('9a000000-0000-4000-8000-000000000007', {
  fr: ['Diots de Savoie à la polenta', 'Saucisses savoyardes cuites au vin blanc, servies avec polenta crémeuse'],
  en: ['Savoyard diots with polenta', 'Savoyard sausages cooked in white wine, served with creamy polenta'],
  ar: ['نقانق سافوا مع البولنتا', 'نقانق سافوا مطبوخة بالنبيذ الأبيض، تقدم مع بولنتا كريمية'],
  zh: ['萨瓦香肠配玉米糊', '白葡萄酒烹制的萨瓦香肠，配奶油玉米糊'],
});
add('9a000000-0000-4000-8000-000000000008', {
  fr: ['Tarte aux myrtilles du Semnoz', 'Tarte maison aux myrtilles sauvages cueillies au Semnoz'],
  en: ['Semnoz blueberry tart', 'Homemade tart with wild blueberries from Semnoz'],
  ar: ['فطيرة التوت البري', 'فطيرة منزلية بالتوت البري البري المقطوف من سيمنوز'],
  zh: ['塞姆诺兹蓝莓馅饼', '用塞姆诺兹野生蓝莓制作的自制馅饼'],
});
add('9a000000-0000-4000-8000-000000000009', {
  fr: ['Gâteau aux noix de Grenoble', 'Gâteau moelleux aux noix de Grenoble et caramel'],
  en: ['Grenoble walnut cake', 'Moist Grenoble walnut cake with caramel'],
  ar: ['كعكة الجوز', 'كعكة رطبة بجوز غرونوبل والكراميل'],
  zh: ['格勒诺布尔核桃蛋糕', '格勒诺布尔核桃焦糖湿润蛋糕'],
});
add('9a000000-0000-4000-8000-00000000000a', {
  fr: ['Crème brûlée à la Gentiane', 'Crème brûlée infusée à la liqueur de Gentiane des Alpes'],
  en: ['Gentian crème brûlée', 'Crème brûlée infused with Alpine Gentian liqueur'],
  ar: ['كريم بروليه بالجنتيان', 'كريم بروليه بنكهة مشروب الجنتيان الألبي'],
  zh: ['龙胆草焦糖布丁', '注入阿尔卑斯龙胆草利口酒的焦糖布丁'],
});

export default rows.map((row, index) => ({
  id: `9b000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
