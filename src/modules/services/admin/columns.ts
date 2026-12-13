import type { AdminTableDescriptor } from '@/core/admin-table';
import { t } from '@/core/i18n';
import type { servicesLoaders } from '@/modules/services/loaders';

type Service = Awaited<ReturnType<typeof servicesLoaders.listAdminServices>>['items'][number];

export const serviceTable: AdminTableDescriptor<Service> = {
  columns: ({ lang }) => [
    { key: 'name', label: t('services.table.name', lang) },
    { key: 'slug', label: t('services.table.slug', lang) },
    { key: 'icon', label: t('services.table.icon', lang) },
    { key: 'sortOrder', label: t('common.sortOrder', lang) },
    { key: 'status', label: t('services.table.status', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'sort',
    label: t('common.sortBy', lang),
    options: [
      { value: 'name:asc', label: t('common.sortNameAsc', lang) },
      { value: 'name:desc', label: t('common.sortNameDesc', lang) },
      { value: 'sortOrder:asc', label: `${t('common.sortBy', lang)} — ${t('common.sortOrder', lang)} ↑` },
    ],
  }],
  rowActions: ({ lang }) => [
    { kind: 'edit', label: t('common.edit', lang) },
    { kind: 'delete', label: t('common.delete', lang) },
  ],
  formatRow: (service, { lang }) => ({
    id: service.id,
    name: service.name || '—',
    slug: service.slug,
    icon: service.icon || '—',
    sortOrder: String(service.sortOrder ?? 0),
    status: service.isActive ? t('common.active', lang) : t('common.inactive', lang),
  }),
};
