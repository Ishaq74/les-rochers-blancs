import type { AdminTableDescriptor } from '@/core/admin-table';
import { t } from '@/core/i18n';
import type { mediaLoaders } from '@/modules/media/loaders';

type MediaItem = Awaited<ReturnType<typeof mediaLoaders.listAdminMedia>>['items'][number];

export const mediaTable: AdminTableDescriptor<MediaItem> = {
  columns: ({ lang }) => [
    { key: 'filename', label: t('media.filename', lang) },
    { key: 'folder', label: t('media.folder', lang) },
    { key: 'size', label: t('media.size', lang) },
    { key: 'createdAt', label: t('common.date', lang) },
  ],
  filters: ({ lang }) => [
    {
      param: 'folder',
      label: t('media.folder', lang),
      options: [
        { value: '', label: t('media.allFolders', lang) },
        { value: 'general', label: t('media.filter.general', lang) },
        { value: 'rooms', label: t('media.filter.rooms', lang) },
        { value: 'restaurant', label: t('media.filter.restaurant', lang) },
        { value: 'blog', label: t('media.filter.blog', lang) },
        { value: 'partners', label: t('media.filter.partners', lang) },
      ],
    },
    {
      param: 'sort',
      label: t('common.sortBy', lang),
      options: [
        { value: 'createdAt_desc', label: t('media.newestFirst', lang) },
        { value: 'createdAt_asc', label: t('media.oldestFirst', lang) },
        { value: 'originalFilename_asc', label: t('media.nameAZ', lang) },
        { value: 'originalFilename_desc', label: t('media.nameZA', lang) },
        { value: 'fileSize_desc', label: t('media.largestFirst', lang) },
        { value: 'fileSize_asc', label: t('media.smallestFirst', lang) },
      ],
    },
  ],
  rowActions: ({ lang }) => [
    { kind: 'edit', label: t('media.mediaDetails', lang) },
    { kind: 'delete', label: t('media.delete', lang) },
  ],
  formatRow: (item, { lang }) => ({
    id: item.id,
    filename: item.originalFilename,
    folder: item.folder || '—',
    size: `${(item.fileSize / 1024).toFixed(0)} ${t('media.sizeUnit', lang)}`,
    createdAt: new Date(item.createdAt).toLocaleDateString(lang),
  }),
};
