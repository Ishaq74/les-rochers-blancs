export function homeJsonLd(options: {
  brandName: string;
  description: string;
  origin: string;
  lang: string;
  address: string;
  phone: string;
  email: string;
}): Record<string, unknown>[] {
  const url = `${options.origin}/${options.lang}/`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: options.brandName,
      url,
      inLanguage: options.lang,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Hotel',
      name: options.brandName,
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
    },
  ];
}
