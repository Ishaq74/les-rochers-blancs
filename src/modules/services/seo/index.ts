import { contentJsonLd, sitePageUrl, type JsonLd, type SeoContent } from '@/core/seo';

interface ServiceForSeo {
  slug: string;
  name: string;
  description?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
}

export function serviceListJsonLd(
  services: Array<Pick<ServiceForSeo, 'slug' | 'name'>>,
  options: SeoContent,
): JsonLd {
  return contentJsonLd(options, {
    type: 'ItemList',
    path: '/services',
    urlKey: null,
    identityKeys: [],
    fields: {
      name: options.title,
      itemListElement: services.map((service, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: service.name,
        url: sitePageUrl(`/services/${service.slug}`, options),
      })),
    },
  });
}

export function serviceJsonLd(service: ServiceForSeo, options: SeoContent & { slug: string }): JsonLd {
  return contentJsonLd(options, {
    type: 'Service',
    path: `/services/${options.slug}`,
    identityKeys: ['provider'],
    fields: {
      name: service.metaTitle || options.title,
      description: service.metaDescription || service.description || '',
      serviceType: options.title,
    },
  });
}
