// Contenus localisés et métadonnées SEO des prestations.
// Les liens internes portent le préfixe de langue : c'est le cocon sémantique.
type Row = {
  id: string;
  serviceId: string;
  locale: string;
  name: string;
  description: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
};

const IDS = {
  ski: '91000000-0000-4000-8000-000000000001',
  randonnee: '91000000-0000-4000-8000-000000000002',
  vtt: '91000000-0000-4000-8000-000000000003',
  seminaire: '91000000-0000-4000-8000-000000000004',
};

function url(locale: string, path: string, label: string): string {
  return '[' + label + '](/' + locale + path + ')';
}
function link(locale: string, slug: string, label: string): string {
  return url(locale, '/services/' + slug, label);
}
function post(locale: string, slug: string, label: string): string {
  return url(locale, '/blog/' + slug, label);
}
function article(intro: string, sections: Array<[string, string]>): string {
  return [intro, ...sections.map(([heading, body]) => '## ' + heading + '\n\n' + body)].join('\n\n');
}

const content = (locale: string, service: keyof typeof IDS): string => {
  const l = (slug: string, label: string) => link(locale, slug, label);
  const p = (slug: string, label: string) => post(locale, slug, label);
  if (locale === 'fr') {
    if (service === 'ski') return article(
      'Le ski et les raquettes sont accessibles directement depuis l’hôtel Les Rochers Blancs, au Semnoz près d’Annecy. Les pistes de ski alpin et nordique commencent à quelques minutes de la réception, et les itinéraires en raquettes traversent les sapins jusqu’aux points de vue sur le lac.',
      [
        ['Ski alpin et ski nordique', 'Le domaine du Semnoz propose des pistes adaptées aux débutants comme aux skieurs confirmés. Les remontées mécaniques sont proches de la propriété. Le matin, vous chaussez vos skis après le petit-déjeuner servi face au massif ; le soir, vous rentrez à pied sans reprendre la voiture. La neige est souvent présente jusqu’au printemps grâce à l’altitude.'],
        ['Raquettes et balades hivernales', 'Les itinéraires en raquettes suivent les sentiers balisés autour des Rochers Blancs. La réception remet un plan des parcours et indique ceux qui sont praticables selon l’enneigement. Une boucle d’une heure suffit pour atteindre un belvédère sur le lac d’Annecy. Nous préparons un sac chaud sur demande pour les départs matinaux.'],
        ['Matériel et accompagnement', 'Les locations de skis et de raquettes se réservent à l’avance auprès de nos partenaires. Nous conseillons un accompagnateur pour les premières sorties hors piste. En fin de journée, le restaurant sert une cuisine savoyarde qui prolonge la sortie sans quitter l’hôtel.'],
        ['Compléter le séjour', 'En été, le même massif se découvre à pied : consultez notre prestation ' + l('randonnee', 'randonnée au Semnoz') + ' et notre ' + p('randonnees-semnoz-depart-hotel', 'guide des randonnées') + '. Pour choisir votre chambre, voyez nos ' + p('chambres-vue-montagne-semnoz', 'chambres avec vue') + '.'],
      ],
    );
    if (service === 'randonnee') return article(
      'La randonnée au Semnoz part directement de l’hôtel Les Rochers Blancs, à Annecy. Le sentier des Rochers Blancs commence près de la réception : en une heure, un belvédère domine le lac ; en quatre heures, le sommet du Semnoz se rejoint sans voiture.',
      [
        ['Des départs sans voiture', 'Trois itinéraires sont indiqués à la réception, avec les temps de marche et les zones ombragées. La boucle courte convient au petit matin, le lac de Peyre propose une pause sous les sapins, et la montée au sommet récompense les marcheurs réguliers. Les premiers tronçons ont un dénivelé modéré.'],
        ['Se préparer en montagne', 'Emportez de l’eau, une veste légère et des chaussures fermées. Le temps change vite en montagne, même l’été. Le personnel prépare un sac avec sandwich, fruit et boisson la veille au soir. Après la marche, une douche chaude et un repas sur place permettent de récupérer sans quitter l’établissement.'],
        ['Randonnée et séjour', 'Les couples, les familles et les marcheurs solitaires trouvent des parcours adaptés à leur rythme. En hiver, les mêmes sentiers se pratiquent en ' + l('ski', 'raquettes') + '. Le restaurant propose une formule rapide le midi et une table plus calme le soir.'],
        ['Aller plus loin', 'Notre ' + p('randonnees-semnoz-depart-hotel', 'article dédié aux randonnées') + ' détaille chaque itinéraire. Pour une approche différente du massif, découvrez le ' + l('vtt', 'VTT au Semnoz') + ' et la ' + p('hotel-semnoz-les-rochers-blancs', 'présentation de l’hôtel') + '.'],
      ],
    );
    if (service === 'vtt') return article(
      'Le VTT au Semnoz offre des pistes de descente et de cross-country à quelques minutes de l’hôtel Les Rochers Blancs. Les sentiers forestiers alternent avec les crêtes ouvertes sur le lac d’Annecy, pour des sorties de deux à quatre heures.',
      [
        ['Pistes et location', 'Les circuits sont balisés par niveau. Location de vélos et casques possible auprès de nos partenaires, avec réservation la veille. Nous indiquons l’état des pistes chaque matin et les tronçons à éviter après la pluie. Le parking privé permet de charger les vélos tranquillement.'],
        ['Une sortie bien organisée', 'Partez avec de l’eau, un casque et une veste légère. La réception prépare un sac de randonnée sur demande et conseille les itinéraires selon votre niveau. Le retour se fait directement à l’hôtel, où une douche et un repas vous attendent.'],
        ['Alternatives et saison', 'En hiver, le massif se pratique en ' + l('ski', 'ski et raquettes') + '. À pied, les mêmes paysages se découvrent en ' + l('randonnee', 'randonnée') + '. Consultez notre ' + p('hotel-semnoz-les-rochers-blancs', 'présentation de l’hôtel') + ' pour les horaires et l’accès.'],
      ],
    );
    return article(
      'Les séminaires au Semnoz se tiennent dans les salles de réunion équipées de l’hôtel Les Rochers Blancs, près d’Annecy. Les équipes profitent d’un cadre montagnard, de chambres sur place et d’une table savoyarde pour prolonger la journée de travail.',
      [
        ['Salles et équipements', 'Les salles accueillent de petits groupes et disposent du matériel de présentation, du Wi-Fi et d’un accès direct à la terrasse. Le personnel prépare la salle selon le format de la réunion : tables en îlot, configuration théâtre ou atelier.'],
        ['Hébergement et restauration', 'Les participants dorment dans les chambres de l’hôtel et prennent leurs repas au restaurant. Une formule demi-pension simplifie l’organisation. Les ' + p('chambres-vue-montagne-semnoz', 'chambres avec vue') + ' permettent d’accueillir les intervenants dans de bonnes conditions.'],
        ['Activités entre les sessions', 'Une pause peut se transformer en ' + l('randonnee', 'balade sur les sentiers') + ' ou en sortie ' + l('vtt', 'VTT') + '. L’équipe concilie le programme de travail et ces parenthèses, avec un retour à l’heure pour la table du soir.'],
      ],
    );
  }
  if (locale === 'en') {
    if (service === 'ski') return article(
      'Ski and snowshoeing start from Les Rochers Blancs in the Semnoz near Annecy. Alpine and cross-country slopes begin minutes from reception, and snowshoe trails run through the fir trees to viewpoints over the lake.',
      [
        ['Alpine and cross-country skiing', 'The Semnoz area suits beginners and experienced skiers alike. Lifts are close to the property. You put on your skis after breakfast facing the massif and walk back in the evening without taking the car. Altitude keeps snow late into spring.'],
        ['Snowshoes and winter walks', 'Marked snowshoe routes circle the Rochers Blancs. Reception hands out a map and says which trails are usable given the snow cover. A one-hour loop reaches a viewpoint over Lake Annecy. Staff prepare a warm bag for early departures on request.'],
        ['Equipment and guidance', 'Rent skis and snowshoes in advance through our partners. We recommend a guide for first off-piste outings. In the evening, the restaurant serves Savoyard food without leaving the hotel.'],
        ['Extend the stay', 'In summer the same massif is explored on foot: see our ' + l('randonnee', 'Semnoz hiking') + ' service and our ' + p('randonnees-semnoz-depart-hotel', 'hiking guide') + '. For rooms, read our ' + p('chambres-vue-montagne-semnoz', 'rooms with a view') + '.'],
      ],
    );
    if (service === 'randonnee') return article(
      'Hiking in the Semnoz starts directly from Les Rochers Blancs near Annecy. The Rochers Blancs path leaves reception: in one hour a viewpoint overlooks the lake, and in four hours you reach the summit without a car.',
      [
        ['Car-free departures', 'Reception gives three routes with walking times and shaded areas. The short loop suits early morning, Lac de Peyre offers a break under the firs, and the summit rewards regular walkers. Early sections have a moderate climb.'],
        ['Prepare for the mountain', 'Bring water, a light jacket and closed shoes. Mountain weather changes quickly, even in summer. Staff prepare a bag the night before. After the walk, a hot shower and a meal on site let you recover without leaving the hotel.'],
        ['Hiking and your stay', 'Couples, families and solo walkers find routes at their own pace. In winter the same paths are used for ' + l('ski', 'snowshoeing') + '. The restaurant serves a quick lunch and a quieter dinner.'],
        ['Go further', 'Our ' + p('randonnees-semnoz-depart-hotel', 'dedicated hiking article') + ' describes every route. For a different view of the massif, try ' + l('vtt', 'mountain biking') + ' and read the ' + p('hotel-semnoz-les-rochers-blancs', 'hotel presentation') + '.'],
      ],
    );
    if (service === 'vtt') return article(
      'Mountain biking in the Semnoz offers downhill and cross-country trails minutes from Les Rochers Blancs. Forest tracks alternate with open ridges over Lake Annecy for two to four hour rides.',
      [
        ['Trails and rental', 'Routes are marked by level. Bikes and helmets can be rented from our partners with booking the day before. We post trail conditions each morning and sections to avoid after rain. Private parking makes loading bikes easy.'],
        ['A well-planned ride', 'Bring water, a helmet and a light jacket. Reception prepares a hiking bag on request and advises routes to match your level. You ride back to the hotel where a shower and a meal await.'],
        ['Alternatives and season', 'In winter the massif turns to ' + l('ski', 'ski and snowshoeing') + '. On foot the same views open up on a ' + l('randonnee', 'hike') + '. See our ' + p('hotel-semnoz-les-rochers-blancs', 'hotel presentation') + ' for access and times.'],
      ],
    );
    return article(
      'Seminars in the Semnoz take place in the equipped meeting rooms of Les Rochers Blancs near Annecy. Teams enjoy a mountain setting, rooms on site and a Savoyard table to extend the working day.',
      [
        ['Rooms and equipment', 'The rooms host small groups with presentation gear, Wi-Fi and direct terrace access. Staff set up the room for the format you need: island tables, theatre layout or workshop.'],
        ['Accommodation and food', 'Guests sleep in the hotel rooms and eat at the restaurant. Half board keeps planning simple. The ' + p('chambres-vue-montagne-semnoz', 'rooms with a view') + ' host speakers comfortably.'],
        ['Activities between sessions', 'A break can become a ' + l('randonnee', 'walk on the trails') + ' or a ' + l('vtt', 'mountain bike ride') + '. The team balances the programme with these pauses, back in time for dinner.'],
      ],
    );
  }
  return article(
    'Les Rochers Blancs propose ski, randonnée, VTT et séminaires au Semnoz, près d’Annecy. Les départs se font depuis l’hôtel.',
    [
      ['Activités', 'Le ' + l('ski', 'ski et raquettes') + ' en hiver, la ' + l('randonnee', 'randonnée') + ' et le ' + l('vtt', 'VTT') + ' en été. Voir le ' + p('hotel-semnoz-les-rochers-blancs', 'guide de l’hôtel') + '.'],
    ],
  );
};

const rows: Row[] = [];
let n = 0;
function add(serviceId: string, locale: string, name: string, description: string, key: keyof typeof IDS, metaTitle: string, metaDescription: string) {
  rows.push({
    id: '92000000-0000-4000-8000-' + String(++n).padStart(12, '0'),
    serviceId, locale, name, description,
    content: content(locale, key), metaTitle, metaDescription,
  });
}

add(IDS.ski, 'fr', 'Ski & Raquettes', 'Pistes de ski et itinéraires en raquettes au départ de l’hôtel, au Semnoz.', 'ski', 'Ski et raquettes au Semnoz depuis l’hôtel', 'Ski et raquettes au Semnoz : pistes proches, location sur place et sentiers depuis l’hôtel. Réservez votre séjour.');
add(IDS.ski, 'en', 'Skiing & Snowshoeing', 'Ski slopes and snowshoe trails starting from the hotel in the Semnoz.', 'ski', 'Ski and snowshoeing in the Semnoz from the hotel', 'Ski and snowshoeing in the Semnoz: nearby slopes, local rental and trails from the hotel. Book your stay.');
add(IDS.ski, 'ar', 'تزلج ومشي بالأحذية الثلجية', 'منحدرات تزلج ومسارات أحذية ثلجية تبدأ من الفندق في سيمونوز.', 'ski', 'تزلج وأحذية ثلجية في سيمونوز', 'تزلج ومشي بالأحذية الثلجية في سيمونوز: منحدرات قريبة وإيجار في المكان ومسارات من الفندق.');
add(IDS.ski, 'zh', '滑雪与雪鞋行走', '从酒店出发的塞姆诺兹滑雪道与雪鞋步道。', 'ski', '塞姆诺兹滑雪与雪鞋行走', '塞姆诺兹滑雪与雪鞋行走：近处雪道、现场租赁、从酒店出发的步道。在线预订。');

add(IDS.randonnee, 'fr', 'Randonnée', 'Sentiers balisés pour tous niveaux dans le massif du Semnoz.', 'randonnee', 'Randonnée au Semnoz au départ de l’hôtel', 'Randonnée au Semnoz dès l’hôtel : belvédère sur le lac, lac de Peyre et sommet. Plans et conseils sur place.');
add(IDS.randonnee, 'en', 'Hiking', 'Marked trails for all levels in the Semnoz massif.', 'randonnee', 'Hiking in the Semnoz: routes from the hotel', 'Hiking in the Semnoz from the hotel: lake viewpoint, Lac de Peyre and summit. Maps and advice on site.');
add(IDS.randonnee, 'ar', 'المشي لمسافات طويلة', 'مسارات مميزة لجميع المستويات في كتلة سيمنوز.', 'randonnee', 'مسارات المشي في سيمونوز من الفندق', 'مسارات المشي في سيمونوز من الفندق: إطلالة على البحيرة وبحير بير والقمة. خرائط ونصائح في المكان.');
add(IDS.randonnee, 'zh', '徒步旅行', '塞姆诺兹山区各级别标记步道。', 'randonnee', '从酒店出发的塞姆诺兹徒步', '从酒店出发的塞姆诺兹徒步：湖景观景点、Peyre 湖与山顶。现场提供地图与建议。');

add(IDS.vtt, 'fr', 'VTT', 'Pistes de descente et de cross-country avec location possible sur place.', 'vtt', 'VTT au Semnoz : pistes et location sur place', 'VTT au Semnoz : pistes balisées, location et conseils à la réception. Partez directement de l’hôtel.');
add(IDS.vtt, 'en', 'Mountain Biking', 'Downhill and cross-country trails with rental available.', 'vtt', 'Mountain biking in the Semnoz: trails and rental', 'Mountain biking in the Semnoz: marked trails, rental and advice at reception. Ride straight from the hotel.');
add(IDS.vtt, 'ar', 'ركوب الدراجات الجبلية', 'مسارات نزول وعبر البلاد مع إمكانية الاستئجار.', 'vtt', 'ركوب الدراجات الجبلية في سيمونوز', 'ركوب الدراجات الجبلية في سيمونوز: مسارات مميزة وإيجار ونصائح في الاستقبال. انطلق من الفندق.');
add(IDS.vtt, 'zh', '山地自行车', '下坡和越野山地车道，可租赁。', 'vtt', '塞姆诺兹山地自行车：车道与租赁', '塞姆诺兹山地自行车：标记车道、租赁与前台建议。从酒店直接出发。');

add(IDS.seminaire, 'fr', 'Séminaires', 'Salles de réunion équipées pour vos séminaires en montagne.', 'seminaire', 'Séminaire au Semnoz : salles et hébergement', 'Séminaire au Semnoz : salles équipées, chambres et table savoyarde. Organisez votre réunion à l’hôtel.');
add(IDS.seminaire, 'en', 'Seminars', 'Equipped meeting rooms for corporate seminars in the mountains.', 'seminaire', 'Seminar in the Semnoz: rooms and accommodation', 'Seminar in the Semnoz: equipped rooms, on-site bedrooms and a Savoyard table. Plan your meeting here.');
add(IDS.seminaire, 'ar', 'ندوات', 'قاعات اجتماعات مجهزة لندوات الشركات في الجبال.', 'seminaire', 'ندوة في سيمونوز: قاعات وإقامة', 'ندوة في سيمونوز: قاعات مجهزة وغرف في المكان ومائدة سافوا. خطط لاجتماعك في الفندق.');
add(IDS.seminaire, 'zh', '研讨会', '设备齐全的会议室，适合山区企业研讨会。', 'seminaire', '塞姆诺兹研讨会：会议室与住宿', '塞姆诺兹研讨会：会议室、酒店住宿与萨瓦餐厅。在酒店安排您的会议。');

export default rows;
