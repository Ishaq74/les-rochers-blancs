export const contentAdminResource = {
  id: 'cms-content',
  management: {
    list: true,
    search: true,
    filters: true,
    sort: false,
    pagination: false,
    stats: false,
    create: true,
    update: true,
    delete: true,
  },
  filters: [
    { id: 'section', type: 'select' },
    { id: 'locale', type: 'select' },
  ],
} as const;
