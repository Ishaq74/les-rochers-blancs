import { DEFAULT_HOTEL_GALLERY, DEFAULT_RESTAURANT_GALLERY } from '@/modules/gallery/domain/default-media';

/** Sections gérées par l'écran d'administration de la galerie. */
export const GALLERY_SECTION_KEYS = ['hotel', 'restaurant', 'rooms'] as const;

export interface GalleryImage {
  id: string;
  sectionKey: string;
  entityId: string | null;
  imageUrl: string;
  altText: string | null;
  caption: string | null;
  sortOrder: number;
  isActive: boolean;
}

export function defaultImagesFor(sectionKey: string): string[] {
  if (sectionKey === 'hotel') return [...DEFAULT_HOTEL_GALLERY];
  if (sectionKey === 'restaurant') return [...DEFAULT_RESTAURANT_GALLERY];
  return [...DEFAULT_HOTEL_GALLERY];
}

export function variantUrl(imageUrl: string, width: number): string {
  if (!imageUrl.startsWith('/uploads/')) return imageUrl;
  const separator = imageUrl.includes('?') ? '&' : '?';
  return `${imageUrl}${separator}w=${width}&format=webp`;
}

export function defaultGalleryImages(sectionKey: string): GalleryImage[] {
  return defaultImagesFor(sectionKey).map((imageUrl, sortOrder) => ({
    id: `default-${sectionKey}-${sortOrder}`,
    sectionKey,
    entityId: null,
    imageUrl,
    altText: '',
    caption: '',
    sortOrder,
    isActive: true,
  }));
}
