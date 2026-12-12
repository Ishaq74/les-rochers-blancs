import { contentJsonLd, type JsonLd, type SeoContent } from '@/core/seo';

export function homeJsonLd(options: SeoContent & {
  description: string;
  address: string;
  phone: string;
  email: string;
}): JsonLd[] {
  return [
    contentJsonLd(options, {
      type: 'WebSite',
      path: '/',
      identityKeys: [],
      fields: { name: options.title, inLanguage: options.lang },
    }),
    contentJsonLd(options, {
      type: 'Hotel',
      path: '/',
      identityKeys: [],
      fields: {
        name: options.title,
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
      },
    }),
  ];
}
