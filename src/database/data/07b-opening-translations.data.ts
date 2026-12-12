// Textes des périodes d'ouverture dans les quatre langues du site.
type Translation = {
  openingId: string;
  locale: string;
  title: string;
  restaurantLabel: string;
  restaurantDates: string;
  hotelLabel: string;
  hotelDates: string;
  closedDays: string;
};

const rows: Translation[] = [];

function add(openingId: string, values: Record<string, Omit<Translation, 'openingId' | 'locale'>>) {
  for (const [locale, text] of Object.entries(values)) {
    rows.push({ openingId, locale, ...text });
  }
}

add('96000000-0000-4000-8000-000000000001', {
  fr: {
    title: 'Saison ÉTÉ',
    restaurantLabel: 'Restaurant',
    restaurantDates: 'Du 9/3/26 au 21/10/26',
    hotelLabel: 'Hôtel',
    hotelDates: 'Du 5/7/26 au 1/9/26 (+week-end juin, septembre, octobre)',
    closedDays: 'Fermé le Lundi et le Dimanche Soir',
  },
  en: {
    title: 'SUMMER Season',
    restaurantLabel: 'Restaurant',
    restaurantDates: 'From 9/3/26 to 21/10/26',
    hotelLabel: 'Hotel',
    hotelDates: 'From 5/7/26 to 1/9/26 (+weekends June, September, October)',
    closedDays: 'Closed on Mondays and Sunday Evenings',
  },
  ar: {
    title: 'موسم الصيف',
    restaurantLabel: 'المطعم',
    restaurantDates: 'من 9/3/26 إلى 21/10/26',
    hotelLabel: 'الفندق',
    hotelDates: 'من 5/7/26 إلى 1/9/26 (+عطلة نهاية الأسبوع يونيو، سبتمبر، أكتوبر)',
    closedDays: 'مغلق يوم الاثنين ومساء الأحد',
  },
  zh: {
    title: '夏季',
    restaurantLabel: '餐厅',
    restaurantDates: '2026年5月9日至2026年10月21日',
    hotelLabel: '酒店',
    hotelDates: '2026年7月5日至2026年9月1日（+六月、九月、十月周末）',
    closedDays: '每周一及周日晚间休息',
  },
});
add('96000000-0000-4000-8000-000000000002', {
  fr: {
    title: 'Saison HIVER',
    restaurantLabel: 'Restaurant',
    restaurantDates: 'Du 9/12/26 au 2/4/27',
    hotelLabel: 'Hôtel',
    hotelDates: 'Du 21/12/26 au 7/1/27 et du 9/2/27 au 10/3/27 (+week-end janvier et mars)',
    closedDays: 'Fermé le Lundi et le Dimanche Soir',
  },
  en: {
    title: 'WINTER Season',
    restaurantLabel: 'Restaurant',
    restaurantDates: 'From 9/12/26 to 2/4/27',
    hotelLabel: 'Hotel',
    hotelDates: 'From 21/12/26 to 7/1/27 and from 9/2/27 to 10/3/27 (+weekends January and March)',
    closedDays: 'Closed on Mondays and Sunday Evenings',
  },
  ar: {
    title: 'موسم الشتاء',
    restaurantLabel: 'المطعم',
    restaurantDates: 'من 9/12/26 إلى 2/4/27',
    hotelLabel: 'الفندق',
    hotelDates: 'من 21/12/26 إلى 7/1/27 ومن 9/2/27 إلى 10/3/27 (+عطلة نهاية الأسبوع يناير ومارس)',
    closedDays: 'مغلق يوم الاثنين ومساء الأحد',
  },
  zh: {
    title: '冬季',
    restaurantLabel: '餐厅',
    restaurantDates: '2026年12月9日至2027年4月2日',
    hotelLabel: '酒店',
    hotelDates: '2026年12月21日至2027年1月7日及2027年2月9日至2027年3月10日（+一月及三月周末）',
    closedDays: '每周一及周日晚间休息',
  },
});

export default rows.map((row, index) => ({
  id: `96100000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
