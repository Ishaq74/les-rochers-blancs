interface ServiceForSeo {
  slug: string;
  name: string;
  description?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
}

const PROVIDER = { '@type': 'Organization', name: 'Les Rochers Blancs' };

export function serviceListJsonLd(
  services: Array<Pick<ServiceForSeo, 'slug' | 'name'>>,
  options: { title: string; lang: string; origin: string },
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: options.title,
    itemListElement: services.map((service, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: service.name,
      url: `${options.origin}/${options.lang}/services/${service.slug}`,
    })),
  };
}

export function serviceJsonLd(
  service: ServiceForSeo,
  options: { title: string; slug: string; lang: string; origin: string },
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.metaTitle || options.title,
    description: service.metaDescription || service.description || '',
    serviceType: options.title,
    provider: PROVIDER,
    url: `${options.origin}/${options.lang}/services/${options.slug}`,
  };
}
