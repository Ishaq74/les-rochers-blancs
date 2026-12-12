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
  options: { title: string; description: string; lang: string; origin: string; resolveUrl: (url: string, origin: string) => string },
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: options.title,
    description: options.description,
    url: `${options.origin}/${options.lang}/gallery`,
    image: sections.flatMap((section) =>
      section.images.map((image) => ({
        '@type': 'ImageObject',
        contentUrl: options.resolveUrl(image.imageUrl, options.origin),
        caption: image.caption || image.altText || section.label,
      })),
    ),
  };
}
