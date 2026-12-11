import { DEFAULT_HOTEL_GALLERY, DEFAULT_RESTAURANT_GALLERY } from '@/lib/default-media';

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
