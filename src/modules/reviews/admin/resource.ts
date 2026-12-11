export const reviewAdminResource = {
  id: 'review',
  management: {
    list: true,
    search: false,
    filters: true,
    sort: false,
    pagination: true,
    stats: false,
    create: false,
    update: true,
    delete: true,
  },
  filters: [
    { id: 'status', type: 'select' },
    { id: 'target', type: 'select' },
  ],
} as const;
