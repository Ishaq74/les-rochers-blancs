import type { AdminTableDescriptor } from '@/core/admin-table';
import { t, type Locale } from '@/core/i18n';
import type { galleryLoaders } from '@/modules/gallery/loaders';

type GalleryImage = Awaited<ReturnType<typeof galleryLoaders.listAdminGallery>>[number];

const editAndDelete = (lang: Locale) => [
  { kind: 'edit', label: t('common.edit', lang) },
  { kind: 'delete', label: t('common.delete', lang) },
];

/** Descripteur de la galerie : le domaine possède ses colonnes et ses actions de ligne. */
export const galleryTable: AdminTableDescriptor<GalleryImage> = {
  columns: ({ lang }) => [
    { key: 'image', label: t('common.imageUrl', lang) },
    { key: 'caption', label: t('gallery.caption', lang) },
    { key: 'altText', label: t('gallery.altText', lang) },
    { key: 'sortOrder', label: t('common.sortOrder', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  rowActions: ({ lang }) => [
    { kind: 'up', label: t('adminGallery.moveUp', lang) },
    { kind: 'down', label: t('adminGallery.moveDown', lang) },
    ...editAndDelete(lang),
  ],
  formatRow: (row, { lang }) => {
    const translation = row.translations.find((item) => item.locale === lang);
    return {
      id: row.id,
      image: row.entityId ? `${row.sectionKey}/${row.entityId}: ${row.imageUrl}` : `${row.sectionKey}: ${row.imageUrl}`,
      caption: translation?.caption || row.caption || '—',
      altText: translation?.altText || row.altText || '—',
      sortOrder: String(row.sortOrder ?? 0),
      status: row.isActive ? t('common.active', lang) : t('common.inactive', lang),
    };
  },
};
