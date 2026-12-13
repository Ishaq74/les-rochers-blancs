import type { AdminTableDescriptor } from '@/core/admin-table';
import { DEFAULT_PARTNER_LOGOS } from '@/modules/gallery/domain/default-media';
import { t, type Locale } from '@/core/i18n';
import type { hotelLoaders } from '@/modules/hotel/loaders';

type Opening = Awaited<ReturnType<typeof hotelLoaders.listAdminOpenings>>['items'][number];
type Partner = Awaited<ReturnType<typeof hotelLoaders.listAdminPartners>>['items'][number];
type Room = Awaited<ReturnType<typeof hotelLoaders.listAdminRooms>>['items'][number];
type RoomExtra = Awaited<ReturnType<typeof hotelLoaders.listAdminRoomExtras>>['items'][number];

const editAndDelete = (lang: Locale) => [
  { kind: 'edit', label: t('common.edit', lang) },
  { kind: 'delete', label: t('common.delete', lang) },
];

export const openingTable: AdminTableDescriptor<Opening> = {
  columns: ({ lang }) => [
    { key: 'season', label: t('openings.table.season', lang) },
    { key: 'year', label: t('openings.table.year', lang) },
    { key: 'restaurant', label: t('openings.table.restaurant', lang) },
    { key: 'hotel', label: t('openings.table.hotel', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'sort',
    label: t('common.sortBy', lang),
    options: [
      { value: 'year:desc', label: t('openings.sort.yearDesc', lang) },
      { value: 'year:asc', label: t('openings.sort.yearAsc', lang) },
      { value: 'season:asc', label: t('openings.sort.seasonAsc', lang) },
    ],
  }],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (row, { lang }) => {
    const translation = row.translations.find((item) => item.locale === lang);
    return {
      id: row.id,
      season: translation?.title || row.season,
      year: String(row.year),
      restaurant: `${row.restaurantStartDate} → ${row.restaurantEndDate}`,
      hotel: `${row.hotelStartDate} → ${row.hotelEndDate}`,
      status: row.isActive ? t('common.active', lang) : t('common.inactive', lang),
    };
  },
};

function imageUrl(value = '') {
  const url = String(value || '').trim();
  return url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://') ? url : '';
}

function websiteUrl(value = '') {
  const url = String(value || '').trim();
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(url)) return `https://${url}`;
  return '';
}

export const partnerTable: AdminTableDescriptor<Partner> = {
  columns: ({ lang }) => [
    { key: 'logo', label: t('partners.table.logo', lang) },
    { key: 'name', label: t('partners.table.name', lang) },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'url', label: t('partners.table.url', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'sort',
    label: t('common.sortBy', lang),
    options: [
      { value: 'name:asc', label: t('common.sortNameAsc', lang) },
      { value: 'name:desc', label: t('common.sortNameDesc', lang) },
      { value: 'sortOrder:asc', label: t('partners.sort.orderAsc', lang) },
    ],
  }],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (row, { lang }) => ({
    id: row.id,
    logo: imageUrl(row.logoUrl ?? '') || DEFAULT_PARTNER_LOGOS[row.slug] || '',
    name: row.name,
    slug: row.slug,
    url: websiteUrl(row.websiteUrl ?? '') || '—',
    status: row.isActive ? t('common.active', lang) : t('common.inactive', lang),
  }),
};

export const roomTable: AdminTableDescriptor<Room> = {
  columns: ({ lang }) => [
    { key: 'name', label: t('rooms.table.name', lang) },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'type', label: t('rooms.table.type', lang) },
    { key: 'capacity', label: t('rooms.table.capacity', lang) },
    { key: 'pricePerNight', label: t('rooms.table.pricePerNight', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'sort',
    label: t('common.sortBy', lang),
    options: [
      { value: 'name:asc', label: t('common.sortNameAsc', lang) },
      { value: 'name:desc', label: t('common.sortNameDesc', lang) },
      { value: 'pricePerNight:asc', label: t('rooms.sort.pricePerNightAsc', lang) },
      { value: 'pricePerNight:desc', label: t('rooms.sort.pricePerNightDesc', lang) },
    ],
  }],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (row, { lang }) => ({
    id: row.id,
    name: row.translations.find((item) => item.locale === lang)?.name || '—',
    slug: row.slug,
    type: row.roomType,
    capacity: String(row.capacity),
    pricePerNight: `${row.pricePerNight} €`,
    status: row.isActive ? t('common.active', lang) : t('common.inactive', lang),
  }),
};

export const roomExtraTable: AdminTableDescriptor<RoomExtra> = {
  columns: ({ lang }) => [
    { key: 'label', label: t('common.label', lang) },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'price', label: t('common.price', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (row, { lang }) => ({
    id: row.id,
    label: row.translations.find((item) => item.locale === lang)?.label || '—',
    slug: row.slug,
    price: row.price || '—',
    status: row.isActive ? t('common.active', lang) : t('common.inactive', lang),
  }),
};
