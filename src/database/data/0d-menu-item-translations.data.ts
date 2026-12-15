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

// Plats du Menu Savoyard (menu actif).
add('9a000000-0000-4000-8000-00000000000b', {
  fr: ['Salade de reblochon chaud', 'Reblochon fondu, lardons, noisettes et salade verte'],
  en: ['Warm Reblochon Salad', 'Melted reblochon, bacon, hazelnuts and green salad'],
  ar: ['سلطة ريبلوشون الدافئة', 'ريبلوشون مذاب ولاردون وبندق وخس أخضر'],
  zh: ['热瑞布罗申奶酪沙拉', '融化瑞布罗申奶酪、培根、榛子和绿叶沙拉'],
});
add('9a000000-0000-4000-8000-00000000000c', {
  fr: ['Tourin savoyard', 'Soupe à l\'oignon gratinée au fromage, servie bien chaude'],
  en: ['Savoyard Onion Soup', 'Cheese-gratinated onion soup, served piping hot'],
  ar: ['شوربة البصل السافوا', 'شوربة بصل مغطاة بالجبنة المشوية، تقدم ساخنة'],
  zh: ['萨瓦洋葱汤', '奶酪焗洋葱汤，热腾腾上桌'],
});
add('9a000000-0000-4000-8000-00000000000d', {
  fr: ['Fondue savoyarde', 'Beaufort, Comté et Emmental fondus, pain de campagne à tremper'],
  en: ['Savoyard Fondue', 'Melted Beaufort, Comté and Emmental with country bread for dipping'],
  ar: ['فوندو سافوا', 'بوفور وكومتيه وإيمنتال مذابة مع خبز ريفي للغمس'],
  zh: ['萨瓦奶酪火锅', '融化博福特、孔泰和埃蒙塔尔奶酪，配乡村面包蘸食'],
});
add('9a000000-0000-4000-8000-00000000000e', {
  fr: ['Raclette de Savoie', 'Fromage à raclette fondu, pommes de terre, cornichons et oignons'],
  en: ['Savoyard Raclette', 'Melted raclette cheese, potatoes, pickles and onions'],
  ar: ['راسليه سافوا', 'جبنة راسليه مذابة وبطاطس ومخللات وبصل'],
  zh: ['萨瓦拉克莱特', '融化拉克莱特奶酪，配土豆、酸黄瓜和洋葱'],
});
add('9a000000-0000-4000-8000-00000000000f', {
  fr: ['Tartiflette au Reblochon', 'Pommes de terre, lardons, oignons et reblochon gratinés au four'],
  en: ['Tartiflette with Reblochon', 'Potatoes, bacon, onions and reblochon baked au gratin'],
  ar: ['تارتيفليت بالريبلوشون', 'بطاطس ولاردون وبصل وريبلوشون مشوي في الفرن'],
  zh: ['瑞布罗申奶酪焗土豆', '土豆、培根、洋葱与瑞布罗申奶酪焗烤'],
});
add('9a000000-0000-4000-8000-000000000010', {
  fr: ['Diots au vin blanc', 'Saucisses de Savoie mijotées au vin blanc, servies avec des pommes de terre'],
  en: ['Diots in White Wine', 'Savoyard sausages simmered in white wine, served with potatoes'],
  ar: ['نقانق سافوا بالنبيذ الأبيض', 'نقانق سافوا مطبوخة على مهل بالنبيذ الأبيض، تقدم مع البطاطس'],
  zh: ['白葡萄酒萨瓦香肠', '白葡萄酒慢炖萨瓦香肠，配土豆'],
});
add('9a000000-0000-4000-8000-000000000011', {
  fr: ['Gâteau de Savoie', 'Le biscuit savoyard léger, servi avec un coulis de fruits rouges'],
  en: ['Savoyard Sponge Cake', 'The light Savoyard biscuit, served with a red berry coulis'],
  ar: ['كعكة سافوا', 'الإسفنجة السافوا الخفيفة، تقدم مع صلصة التوت الأحمر'],
  zh: ['萨瓦海绵蛋糕', '轻盈的萨瓦传统蛋糕，配红色浆果酱'],
});
add('9a000000-0000-4000-8000-000000000012', {
  fr: ['Tarte aux pommes du Semnoz', 'Pommes du verger et pâte sucrée maison, servie tiède'],
  en: ['Semnoz Apple Tart', 'Orchard apples and homemade sweet pastry, served warm'],
  ar: ['فطيرة التفاح من سيمنوز', 'تفاح البستان وعجينة حلوة منزلية، تقدم دافئة'],
  zh: ['塞姆诺兹苹果派', '果园苹果配自制甜酥皮，温热上桌'],
});

export default rows.map((row, index) => ({
  id: `9b000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
