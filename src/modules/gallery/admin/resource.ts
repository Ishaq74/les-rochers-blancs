export const galleryAdminResource = {
  id: 'gallery-image',
  management: {
    list: true,
    search: false,
    filters: true,
    sort: true,
    pagination: false,
    stats: false,
    create: true,
    update: true,
    delete: true,
  },
  filters: [
    { id: 'section', type: 'select' },
    { id: 'entity', type: 'select' },
  ],
} as const;
