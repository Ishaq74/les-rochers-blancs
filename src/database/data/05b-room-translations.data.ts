// Noms et descriptions des chambres dans les quatre langues du site.
type Translation = { roomId: string; locale: string; name: string; description: string };

const rows: Translation[] = [];

function add(roomId: string, values: Record<string, [string, string]>) {
  for (const [locale, [name, description]] of Object.entries(values)) {
    rows.push({ roomId, locale, name, description });
  }
}

add('94000000-0000-4000-8000-000000000001', {
  fr: ['Chambre 1 personne', 'Chambre confortable pour une personne avec salle de bain, WC, télévision et wifi.'],
  en: ['Single room', 'Comfortable single room with bathroom, WC, television and wifi.'],
  ar: ['غرفة فردية', 'غرفة فردية مريحة مع حمام ومرحاض وتلفزيون وواي فاي.'],
  zh: ['单人房', '舒适的单人房，配有浴室、卫生间、电视和无线网络。'],
});
add('94000000-0000-4000-8000-000000000002', {
  fr: ['Chambre 2 personnes (1 lit)', 'Chambre double avec un grand lit, salle de bain, WC, télévision et wifi.'],
  en: ['Double room (1 bed)', 'Double room with one large bed, bathroom, WC, television and wifi.'],
  ar: ['غرفة مزدوجة (سرير واحد)', 'غرفة مزدوجة مع سرير كبير واحد، حمام، مرحاض، تلفزيون وواي فاي.'],
  zh: ['双人房（一张床）', '双人房，配有一张大床、浴室、卫生间、电视和无线网络。'],
});
add('94000000-0000-4000-8000-000000000003', {
  fr: ['Chambre 2 personnes (2 lits)', 'Chambre double avec deux lits séparés, salle de bain, WC, télévision et wifi.'],
  en: ['Double room (2 beds)', 'Double room with two separate beds, bathroom, WC, television and wifi.'],
  ar: ['غرفة مزدوجة (سريرين)', 'غرفة مزدوجة مع سريرين منفصلين، حمام، مرحاض، تلفزيون وواي فاي.'],
  zh: ['双人房（两张床）', '双人房，配有两张独立床、浴室、卫生间、电视和无线网络。'],
});
add('94000000-0000-4000-8000-000000000004', {
  fr: ['Chambre 3 personnes', 'Chambre spacieuse pour trois personnes avec salle de bain, WC, télévision et wifi.'],
  en: ['Triple room', 'Spacious triple room with bathroom, WC, television and wifi.'],
  ar: ['غرفة ثلاثية', 'غرفة ثلاثية واسعة مع حمام ومرحاض وتلفزيون وواي فاي.'],
  zh: ['三人房', '宽敞的三人房，配有浴室、卫生间、电视和无线网络。'],
});
add('94000000-0000-4000-8000-000000000005', {
  fr: ['Chambre 4 personnes', 'Grande chambre familiale pour quatre personnes avec salle de bain, WC, télévision et wifi.'],
  en: ['Quadruple room', 'Large family room for four with bathroom, WC, television and wifi.'],
  ar: ['غرفة رباعية', 'غرفة عائلية كبيرة لأربعة أشخاص مع حمام ومرحاض وتلفزيون وواي فاي.'],
  zh: ['四人房', '宽敞的四人家庭房，配有浴室、卫生间、电视和无线网络。'],
});
add('94000000-0000-4000-8000-000000000006', {
  fr: ['Chambre 5 personnes', 'Notre plus grande chambre pour cinq personnes avec salle de bain, WC, télévision et wifi.'],
  en: ['Five-person room', 'Our largest room for five people with bathroom, WC, television and wifi.'],
  ar: ['غرفة لخمسة أشخاص', 'أكبر غرفنا لخمسة أشخاص مع حمام ومرحاض وتلفزيون وواي فاي.'],
  zh: ['五人房', '我们最大的五人房，配有浴室、卫生间、电视和无线网络。'],
});

export default rows.map((row, index) => ({
  id: `94100000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  ...row,
}));
