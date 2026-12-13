import type { AdminTableDescriptor } from '@/core/admin-table';
import { t } from '@/core/i18n';
import type { contentLoaders } from '@/modules/content/loaders';

type CmsPage = Awaited<ReturnType<typeof contentLoaders.listAdminPages>>['items'][number];

export const cmsPageTable: AdminTableDescriptor<CmsPage> = {
  columns: ({ lang }) => [
    { key: 'title', label: t('contentManager.pageForm.title', lang) },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'type', label: t('common.type', lang) },
    { key: 'modified', label: t('contentManager.table.modified', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'type',
    label: t('common.type', lang),
    options: [
      { value: '', label: t('contentManager.filterAll', lang) },
      { value: 'system', label: t('contentManager.filterSystem', lang) },
      { value: 'custom', label: t('contentManager.filterCustom', lang) },
    ],
  }],
  rowActions: ({ lang }) => [
    { kind: 'edit', label: t('common.edit', lang) },
    { kind: 'delete', label: t('common.delete', lang) },
  ],
  formatRow: (item, { lang }) => ({
    id: item.slug,
    title: item.title,
    slug: `/${item.slug}`,
    type: item.isSystem ? t('contentManager.system', lang) : t('contentManager.custom', lang),
    modified: item.updatedAt
      ? new Date(item.updatedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
      : '—',
  }),
};
