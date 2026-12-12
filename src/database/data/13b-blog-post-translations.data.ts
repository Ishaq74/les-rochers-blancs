// Contenus localisés et métadonnées SEO. Une entrée = un article x une langue.
// Les liens internes portent le préfixe de langue courant : c'est le cocon sémantique.
type Entry = {
  postId: string;
  locale: string;
  title: string;
  excerpt: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
};

const IDs = {
  hotel: 'c1000000-0000-4000-8000-000000000001',
  restaurant: 'c1000000-0000-4000-8000-000000000002',
  rooms: 'c1000000-0000-4000-8000-000000000003',
  hikes: 'c1000000-0000-4000-8000-000000000004',
};

function url(locale: string, slug: string, label: string): string {
  return "[" + label + "](/" + locale + "/blog/" + slug + ")";
}

function article(intro: string, sections: Array<[string, string]>): string {
  return [intro, ...sections.map(([heading, body]) => "## " + heading + "\n\n" + body)].join("\n\n");
}

const hotelContent = (locale: string): string => {
  const l = (slug: string, label: string) => url(locale, slug, label);
  if (locale === "fr") return article(
    "Les Rochers Blancs est un hôtel au Semnoz, à Annecy, pour les voyageurs qui veulent dormir près de la montagne sans renoncer au confort. Les chambres regardent les Rochers Blancs et le lac. Le petit-déjeuner est servi face au massif, et les sentiers commencent à dix minutes de la porte.",
    [
      ["Pourquoi un hôtel au Semnoz", "Le Semnoz est un site naturel protégé, à quelques minutes d'Annecy. Notre position est rare : assez haute pour la vue, assez basse pour rester accessible toute l'année. Les chambres sont calmes, chauffées et pourvues d'une salle d'eau privative. Le parking est privé. Les couples, les familles et les randonneurs trouvent ici le même accueil simple. La montagne n'est pas un décor : elle commence au bout du jardin."],
      ["Une table de montagne sur place", "Le restaurant travaille les produits de Haute-Savoie : fromages affinés, charcuterie artisanale, pommes de terre et herbes fraîches. La carte suit les saisons. Le midi, une formule rapide précède la randonnée ; le soir, la salle se fait plus calme. Lisez notre " + l("restaurant-semnoz-cuisine-savoyarde", "article dédié au restaurant") + " pour les plats et les horaires."],
      ["Des chambres tournées vers la vue", "Les chambres doubles, twins et suites familiales offrent une literie soignée et une décoration de bois et de pierre. Certaines disposent d'une terrasse privative. Pour choisir, consultez notre " + l("chambres-vue-montagne-semnoz", "guide des chambres avec vue") + ". Le Wi-Fi couvre tout l'établissement et chaque chambre possède un chauffage indépendant."],
      ["Les randonnées dès l'hôtel", "Le sentier des Rochers Blancs part de la réception. En une heure, un belvédère domine le lac d'Annecy ; en quatre heures, le sommet du Semnoz se rejoint sans voiture. Nous préparons un sac sur demande. Notre " + l("randonnees-semnoz-depart-hotel", "guide des randonnées au Semnoz") + " détaille les trois itinéraires et les précautions saisonnières."],
      ["Réserver son séjour", "La réservation se fait en ligne, en quelques étapes, via le bouton Réserver une chambre présent sur chaque page. Que vous veniez pour un week-end à Annecy, une semaine de montagne ou une table gourmande, Les Rochers Blancs reste une adresse chaleureuse au Semnoz."],
    ],
  );
  if (locale === "en") return article(
    "Les Rochers Blancs is a hotel in the Semnoz near Annecy for travellers who want to sleep close to the mountains without losing comfort. Rooms face the cliffs and Lake Annecy. Breakfast is served facing the massif, and trails start ten minutes from the door.",
    [
      ["Why a hotel in the Semnoz", "The Semnoz is a protected natural site minutes from Annecy. Our position is rare: high enough for the view, low enough to stay accessible all year. Rooms are quiet, heated and have a private bathroom. Parking is private. Couples, families and hikers receive the same welcome. The mountain is not a backdrop; it begins at the end of the garden."],
      ["Mountain food on site", "The restaurant works with Haute-Savoie produce: aged cheese, artisan cured meat, potatoes and fresh herbs. The menu follows the seasons. At lunch a quick formula precedes the hike; in the evening the room settles down. Read our " + l("restaurant-semnoz-cuisine-savoyarde", "restaurant article") + " for dishes and times."],
      ["Rooms facing the view", "Double, twin and family rooms offer quality bedding and a decor of wood and stone. Some have a private terrace. See our " + l("chambres-vue-montagne-semnoz", "rooms with a view guide") + ". Wi-Fi covers the property and each room has independent heating."],
      ["Hikes from the hotel", "The Rochers Blancs path starts at reception. In one hour a viewpoint overlooks Lake Annecy; in four hours you reach the Semnoz summit without a car. We prepare a bag on request. Our " + l("randonnees-semnoz-depart-hotel", "Semnoz hikes guide") + " lists three routes and seasonal advice."],
      ["Book your stay", "Booking takes a few online steps through the Book a room button on every page. For a weekend in Annecy, a mountain week or a gourmet table, Les Rochers Blancs is a warm address in the Semnoz."],
    ],
  );
  return article(
    "Les Rochers Blancs est un hôtel familial au Semnoz, près d'Annecy. Les chambres offrent une vue sur la montagne et le lac. Le restaurant sert une cuisine de montagne. Les sentiers commencent près de l'hôtel.",
    [
      ["Hébergement et table", "Les chambres sont calmes et équipées d'une salle d'eau privative. Le restaurant propose des spécialités savoyardes selon les saisons. Le " + l("restaurant-semnoz-cuisine-savoyarde", "restaurant") + " et les " + l("chambres-vue-montagne-semnoz", "chambres avec vue") + " complètent le séjour."],
      ["Randonnées", "Le sentier des Rochers Blancs part de la réception. Voir le " + l("randonnees-semnoz-depart-hotel", "guide des randonnées") + "."],
    ],
  );
};

const restaurantContent = (locale: string): string => {
  const l = (slug: string, label: string) => url(locale, slug, label);
  if (locale === "fr") return article(
    "Le restaurant des Rochers Blancs au Semnoz propose une cuisine savoyarde faite de produits locaux. Fondue, raclette, gratins et herbes de montagne composent une carte courte, lisible et changée selon les saisons.",
    [
      ["Les spécialités de la carte", "La fondue et la raclette utilisent des fromages affinés par nos producteurs partenaires. Les gratins de pommes de terre accompagnent les viandes locales. En été, les salades mettent en valeur les herbes et les légumes de saison ; en hiver, les plats mijotés réchauffent après la neige. Chaque assiette reste simple : peu d'éléments, des produits identifiables et une cuisson maîtrisée."],
      ["Une table intégrée à l'hôtel", "Le restaurant appartient à l'hôtel Les Rochers Blancs. Les clients dînent sans déplacer leur véhicule et rejoignent leur chambre en quelques pas. Nous conseillons de réserver le soir, surtout le week-end. La " + l("hotel-semnoz-les-rochers-blancs", "présentation de l'hôtel") + " précise l'accueil et les horaires généraux."],
      ["Produits locaux et saison", "Nous achetons court : fromage, lait, beurre, légumes et herbes viennent de producteurs identifiés de Haute-Savoie. Cette contrainte renforce le goût et protège les savoir-faire locaux. La cuisine savoyarde n'est pas un décor touristique ici, mais une pratique de chaque jour."],
      ["Horaires et réservation", "Le service du midi va de midi à quatorze heures. Le dîner est servi de dix-neuf heures à vingt et une heures. La terrasse ouvre dès que la météo le permet, avec une vue sur les Rochers Blancs. Pour réserver une chambre et une table, utilisez le bouton Réserver une chambre."],
    ],
  );
  if (locale === "en") return article(
    "The Rochers Blancs restaurant in the Semnoz serves Savoyard cuisine made with local produce. Fondue, raclette, potato gratines and mountain herbs make a short, readable menu that changes with the seasons.",
    [
      ["Signature dishes", "Fondue and raclette use cheeses aged by our partner producers. Potato gratines accompany local meats. In summer, salads highlight herbs and seasonal vegetables; in winter, slow-cooked dishes warm you after snow. Each plate stays simple: few elements, identifiable products, controlled cooking."],
      ["A restaurant inside the hotel", "The restaurant belongs to Les Rochers Blancs hotel. Guests dine without moving their car and reach their room in a few steps. We recommend booking in the evening, especially at weekends. The " + l("hotel-semnoz-les-rochers-blancs", "hotel presentation") + " describes the welcome and general times."],
      ["Local produce and season", "We buy short: cheese, milk, butter, vegetables and herbs come from identified Haute-Savoie producers. This strengthens flavour and protects local know-how. Savoyard cuisine is a daily practice here, not a tourist prop."],
      ["Times and booking", "Lunch runs from noon to two. Dinner is served from seven to nine in the evening. The terrace opens when weather allows, with a view of the Rochers Blancs. Use the Book a room button to reserve a room and a table."],
    ],
  );
  return article(
    "Le restaurant des Rochers Blancs au Semnoz sert une cuisine savoyarde avec des produits locaux. Fondue, raclette et gratins composent la carte selon les saisons.",
    [["Table et horaires", "Le restaurant fait partie de l'hôtel. Voir la " + l("hotel-semnoz-les-rochers-blancs", "présentation de l'hôtel") + " pour les horaires."]],
  );
};

const roomsContent = (locale: string): string => {
  const l = (slug: string, label: string) => url(locale, slug, label);
  if (locale === "fr") return article(
    "Une chambre avec vue montagne au Semnoz change le séjour. Aux Rochers Blancs, les fenêtres donnent sur les Rochers Blancs et le massif. Le matin, la lumière passe sur le bois et la pierre ; le soir, la vue se ferme sur les sapins.",
    [
      ["Choisir sa chambre", "La chambre double accueille deux voyageurs et ouvre sur la vallée. La chambre twin sépare les lits. La suite familiale ajoute un espace de vie et deux chambres reliées. Les chambres avec terrasse sont peu nombreuses et se réservent tôt en été. Précisez vos préférences au moment de la réservation."],
      ["Confort et services", "La literie est renouvelée régulièrement, le chauffage est indépendant et le Wi-Fi couvre tout l'établissement. Une petite table permet de manger sur place après une randonnée. Le parking privé se trouve à quelques mètres de l'entrée. Le petit-déjeuner est servi face au massif ; un sac de randonnée peut être préparé la veille."],
      ["Compléter le séjour", "Pour les itinéraires, lisez notre " + l("randonnees-semnoz-depart-hotel", "article sur les randonnées") + ". Pour un séjour gourmand, ajoutez une table au " + l("restaurant-semnoz-cuisine-savoyarde", "restaurant") + " lors de la réservation."],
    ],
  );
  if (locale === "en") return article(
    "A room with a mountain view in the Semnoz changes the stay. At Les Rochers Blancs, windows face the cliffs and the massif. Morning light reaches the wood and stone decor; evening closes on the fir trees.",
    [
      ["Choose your room", "The double room suits two travellers and opens onto the valley. The twin separates beds. The family suite adds a living area and two connected rooms. Terrace rooms are few and book early in summer. State your preference when booking."],
      ["Comfort and service", "Bedding is renewed regularly, heating is independent and Wi-Fi covers the property. A small table allows a late meal after a hike. Private parking is a few metres away. Breakfast is served facing the massif and a hiking bag can be prepared the night before."],
      ["Complete the stay", "For routes, read our " + l("randonnees-semnoz-depart-hotel", "hiking article") + ". For a gourmet stay, add a table at the " + l("restaurant-semnoz-cuisine-savoyarde", "restaurant") + "."],
    ],
  );
  return article(
    "Les chambres des Rochers Blancs au Semnoz offrent une vue sur la montagne et le lac. Elles disposent d'une salle d'eau privative et d'un chauffage indépendant.",
    [["Catégories", "Double, twin et suite familiale. Voir le " + l("randonnees-semnoz-depart-hotel", "guide des randonnées") + "."]],
  );
};

const hikesContent = (locale: string): string => {
  const l = (slug: string, label: string) => url(locale, slug, label);
  if (locale === "fr") return article(
    "Les randonnées au Semnoz commencent directement à l'hôtel Les Rochers Blancs. Le sentier des Rochers Blancs part de la réception. En une heure, un belvédère domine le lac d'Annecy ; en quatre heures, le sommet du Semnoz se rejoint sans voiture.",
    [
      ["Trois itinéraires depuis la propriété", "Le premier itinéraire mène au point de vue des Rochers Blancs, une boucle courte pour le matin. Le deuxième rejoint le lac de Peyre avec une pause ombragée. Le troisième monte au sommet et redescend par le versant est. La réception remet un plan simple avec les durées et les zones ombragées."],
      ["Préparer sa randonnée", "Emportez de l'eau, une veste légère et des chaussures fermées. La météo change vite en montagne, même l'été. Le personnel prépare un sac avec sandwich, fruit et boisson sur demande la veille. Après la marche, une douche chaude et un repas sur place permettent de récupérer sans quitter l'hôtel."],
      ["Saison et sécurité", "Au printemps, les sentiers peuvent être boueux. En hiver, la neige demande des équipements adaptés. Chaque matin, nous indiquons l'état des chemins et les itinéraires déconseillés. Pour prolonger le séjour, consultez la " + l("hotel-semnoz-les-rochers-blancs", "présentation de l'hôtel") + " et nos " + l("chambres-vue-montagne-semnoz", "chambres avec vue") + "."],
    ],
  );
  if (locale === "en") return article(
    "Hikes in the Semnoz start directly from Les Rochers Blancs. The Rochers Blancs path leaves reception. In one hour a viewpoint overlooks Lake Annecy; in four hours you reach the summit without a car.",
    [
      ["Three routes from the property", "The first route leads to the Rochers Blancs viewpoint, a short morning loop. The second reaches Lac de Peyre with a shady break. The third climbs to the summit and descends on the eastern side. Reception gives a simple map with timings and shaded areas."],
      ["Prepare your hike", "Bring water, a light jacket and closed shoes. Mountain weather changes quickly, even in summer. Staff prepare a bag with a sandwich, fruit and a drink the night before. After the walk, a hot shower and a meal on site let you recover without leaving the hotel."],
      ["Season and safety", "Spring paths can be muddy. Winter snow needs proper equipment. Every morning we post trail conditions and routes to avoid. To extend your stay, read the " + l("hotel-semnoz-les-rochers-blancs", "hotel presentation") + " and our " + l("chambres-vue-montagne-semnoz", "rooms with a view") + "."],
    ],
  );
  return article(
    "Les randonnées au Semnoz partent directement de l'hôtel Les Rochers Blancs. En une heure, une vue sur le lac ; en quatre heures, le sommet.",
    [["Préparation", "Eau, veste légère et chaussures fermées. Voir la " + l("hotel-semnoz-les-rochers-blancs", "présentation de l'hôtel") + "."]],
  );
};

const posts: Array<{
  id: string; postId: string; locale: string; title: string; excerpt: string;
  content: string; metaTitle: string; metaDescription: string;
}> = [];
const push = (postId: string, locale: string, title: string, excerpt: string, content: string, metaTitle: string, metaDescription: string, index: number) => {
  posts.push({ id: 'c3000000-0000-4000-8000-' + String(index).padStart(12, '0'), postId, locale, title, excerpt, content, metaTitle, metaDescription });
};

push(IDs.hotel, 'fr', 'Hôtel au Semnoz : Les Rochers Blancs', 'Un hôtel familial au Semnoz, près d’Annecy, avec vue montagne, restaurant et sentiers dès la porte.', hotelContent('fr'), 'Hôtel au Semnoz près d’Annecy : chambres et restaurant', 'Hôtel au Semnoz près d’Annecy : chambres avec vue, restaurant savoyard et randonnées dès la porte. Réservez en ligne.', 1);
push(IDs.hotel, 'en', 'Hotel in the Semnoz near Annecy', 'A family hotel in the Semnoz with mountain views, a restaurant and trails from the door.', hotelContent('en'), 'Hotel in the Semnoz near Annecy: rooms and restaurant', 'Hotel in the Semnoz near Annecy: mountain-view rooms, Savoyard restaurant and trails from the door. Book online.', 2);
push(IDs.hotel, 'ar', 'فندق في سيمونوز قرب أنسي', 'فندق عائلي في سيمونوز بإطلالة جبلية ومطعم ومسارات من المكان.', hotelContent('ar'), 'فندق في سيمونوز قرب أنسي: غرف ومطعم', 'فندق في سيمونوز قرب أنسي: غرف بإطلالة ومطعم سافوا ومسارات من الباب. احجز عبر الإنترنت.', 3);
push(IDs.hotel, 'zh', '塞姆诺兹酒店：Les Rochers Blancs', '靠近安纳西的家庭酒店，山景客房、餐厅与从酒店出发的徒步路线。', hotelContent('zh'), '塞姆诺兹酒店：靠近安纳西，山景客房与萨瓦餐厅', '塞姆诺兹靠近安纳西的酒店：山景客房、萨瓦餐厅、门口出发的徒步路线。在线预订。', 4);

push(IDs.restaurant, 'fr', 'Restaurant au Semnoz : cuisine savoyarde', 'Fondue, raclette, gratins et produits locaux au restaurant des Rochers Blancs.', restaurantContent('fr'), 'Restaurant Semnoz : fondue, raclette et cuisine savoyarde', 'Restaurant au Semnoz : fondue, raclette et produits locaux de Haute-Savoie. Dînez aux Rochers Blancs.', 5);
push(IDs.restaurant, 'en', 'Restaurant in the Semnoz: Savoyard cuisine', 'Fondue, raclette, potato gratines and local produce at Rochers Blancs.', restaurantContent('en'), 'Restaurant in the Semnoz: fondue and Savoyard food', 'Restaurant in the Semnoz: fondue, raclette and local Haute-Savoie produce. Dine at Rochers Blancs.', 6);
push(IDs.restaurant, 'ar', 'مطعم في سيمونوز: مطبخ سافوا', 'فوندو وراكليت ومنتجات محلية في مطعم روشر بلان.', restaurantContent('ar'), 'مطعم في سيمونوز: فوندو وراكليت ومطبخ سافوا', 'مطعم في سيمونوز: فوندو وراكليت ومنتجات سافوا المحلية. تناول العشاء في روشر بلان.', 7);
push(IDs.restaurant, 'zh', '塞姆诺兹餐厅：萨瓦风味', '芝士火锅、烤芝士与本地食材，位于 Les Rochers Blancs 餐厅。', restaurantContent('zh'), '塞姆诺兹餐厅：芝士火锅、烤芝士与萨瓦风味', '塞姆诺兹餐厅：芝士火锅、烤芝士与上萨瓦本地食材。在 Rochers Blancs 用餐。', 8);

push(IDs.rooms, 'fr', 'Chambre avec vue montagne au Semnoz', 'Chambres doubles, twins et suites familiales face aux Rochers Blancs.', roomsContent('fr'), 'Chambre vue montagne au Semnoz : double, twin, suite', 'Chambre avec vue montagne au Semnoz : double, twin ou suite familiale. Choisissez et réservez.', 9);
push(IDs.rooms, 'en', 'Room with a mountain view in the Semnoz', 'Double, twin and family suites overlooking the Rochers Blancs cliffs.', roomsContent('en'), 'Mountain-view rooms in the Semnoz: double and family', 'Room with a mountain view in the Semnoz: double, twin or family suite. Choose and book.', 10);
push(IDs.rooms, 'ar', 'غرفة بإطلالة جبلية في سيمونوز', 'غرف مزدوجة وتوأمية وأجنحة عائلية بإطلالة على روشر بلان.', roomsContent('ar'), 'غرفة بإطلالة جبلية في سيمونوز: مزدوجة وعائلية', 'غرفة بإطلالة جبلية في سيمونوز: مزدوجة أو توأمية أو جناح عائلي. اختر واحجز.', 11);
push(IDs.rooms, 'zh', '塞姆诺兹山景客房', '双人间、双床间和家庭套房，可眺望 Rochers Blancs 岩壁。', roomsContent('zh'), '塞姆诺兹山景客房：双人间、双床间与家庭套房', '塞姆诺兹山景客房：双人间、双床间或家庭套房。选择房型并预订。', 12);

push(IDs.hikes, 'fr', 'Randonnées au Semnoz depuis l’hôtel', 'Trois itinéraires dès les Rochers Blancs : belvédère, lac de Peyre et sommet.', hikesContent('fr'), 'Randonnées au Semnoz : itinéraires au départ de l’hôtel', 'Randonnées au Semnoz dès l’hôtel : belvédère sur le lac, lac de Peyre et sommet. Plans et conseils sur place.', 13);
push(IDs.hikes, 'en', 'Hikes in the Semnoz from the hotel', 'Three routes from Rochers Blancs: lake viewpoint, Lac de Peyre and summit.', hikesContent('en'), 'Hikes in the Semnoz from the hotel: three signed routes', 'Hikes in the Semnoz from the hotel: lake viewpoint, Lac de Peyre and summit. Maps and advice on site.', 14);
push(IDs.hikes, 'ar', 'مسارات سيمونوز من الفندق: ثلاثة طرق محددة', 'ثلاثة مسارات من روشر بلان: إطلالة على البحيرة وبحير بير والقمة.', hikesContent('ar'), 'مسارات سيمونوز من الفندق: ثلاثة طرق محددة', 'مسارات في سيمونوز من الفندق: إطلالة على البحيرة وبحير بير والقمة. خرائط ونصائح في المكان.', 15);
push(IDs.hikes, 'zh', '从酒店出发的塞姆诺兹徒步：湖景、Peyre 湖与山顶三条路线', '三条路线：湖景观景点、Peyre 湖和塞姆诺兹峰。', hikesContent('zh'), '从酒店出发的塞姆诺兹徒步：湖景、Peyre 湖与山顶三条路线', '从酒店出发的塞姆诺兹徒步：湖景、Peyre 湖与山顶三条路线：湖景观景点、Peyre 湖与山顶。现场提供地图与建议。', 16);

export default posts;
