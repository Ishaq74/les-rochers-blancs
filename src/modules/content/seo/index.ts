import { contentJsonLd, type JsonLd, type SeoContent } from '@/core/seo';

export function homeJsonLd(options: SeoContent & {
  description: string;
  address?: string;
  phone?: string;
  email?: string;
}): JsonLd[] {
  const address = options.address?.trim();
  const phone = options.phone?.trim();
  const email = options.email?.trim();
  for (const [key, value] of Object.entries({
    contact_address: address,
    contact_phone: phone,
    contact_email: email,
  })) {
    if (!value) console.warn(`[seo] Missing site setting "${key}"; omitting it from Hotel JSON-LD.`);
  }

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
          ...(address ? { streetAddress: 'Le Semnoz' } : {}),
          addressLocality: 'Viuz-la-Chiesaz',
          addressRegion: 'Haute-Savoie',
          postalCode: '74540',
          addressCountry: 'FR',
        },
        ...(phone ? { telephone: phone } : {}),
        ...(email ? { email } : {}),
        hasMap: 'https://maps.google.com/?q=Les+Rochers+Blancs+Semnoz',
      },
    }),
  ];
}
