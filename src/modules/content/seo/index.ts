import { jsonLd, type JsonLd, type SeoContext } from '@/core/seo';

export function homeJsonLd(options: SeoContext & {
  description: string;
  address: string;
  phone: string;
  email: string;
}): JsonLd[] {
  const url = `${options.origin}/${options.lang}/`;
  return [
    jsonLd('WebSite', { name: options.title, url, inLanguage: options.lang }),
    jsonLd('Hotel', {
      name: options.title,
      url,
      description: options.description,
      address: {
        '@type': 'PostalAddress',
        streetAddress: options.address,
        addressLocality: 'Bourg-Saint-Maurice',
        addressRegion: 'Savoie',
        postalCode: '73700',
        addressCountry: 'FR',
      },
      telephone: options.phone,
      email: options.email,
      hasMap: 'https://maps.google.com/?q=Les+Rochers+Blancs+Bourg-Saint-Maurice',
    }),
  ];
}
