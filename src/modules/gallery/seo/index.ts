import { contentJsonLd, seoOrigin, type JsonLd, type SeoContext } from '@/core/seo';

interface GalleryImageForSeo {
  imageUrl: string;
  caption?: string | null;
  altText?: string | null;
}

interface GallerySectionForSeo {
  label: string;
  images: GalleryImageForSeo[];
}

export function galleryJsonLd(
  sections: GallerySectionForSeo[],
  options: SeoContext & {
    description: string;
    resolveUrl: (url: string, origin: string) => string;
  },
): JsonLd {
  return contentJsonLd(options, {
    type: 'ImageGallery',
    path: '/gallery',
    identityKeys: [],
    fields: {
      name: options.title,
      description: options.description,
      image: sections.flatMap((section) =>
        section.images.map((image) => ({
          '@type': 'ImageObject',
          contentUrl: options.resolveUrl(image.imageUrl, seoOrigin(options)),
          caption: image.caption || image.altText || section.label,
        })),
      ),
    },
  });
}
