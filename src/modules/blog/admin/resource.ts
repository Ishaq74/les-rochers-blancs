export interface BlogAdminFilter {
  id: string;
  type: 'search' | 'select' | 'date';
}

export interface BlogAdminResource {
  id: string;
  management: {
    list: boolean;
    search: boolean;
    filters: boolean;
    sort: boolean;
    pagination: boolean;
    stats: boolean;
    create: boolean;
    update: boolean;
    delete: boolean;
  };
  filters: readonly BlogAdminFilter[];
}

export const blogPostAdminResource: BlogAdminResource = {
  id: 'blog-post',
  management: {
    list: true,
    search: true,
    filters: true,
    sort: false,
    pagination: true,
    stats: true,
    create: true,
    update: true,
    delete: true,
  },
  filters: [
    { id: 'search', type: 'search' },
    { id: 'status', type: 'select' },
    { id: 'category', type: 'select' },
    { id: 'locale', type: 'select' },
  ],
};

export const blogCategoryAdminResource: BlogAdminResource = {
  id: 'blog-category',
  management: {
    list: true,
    search: false,
    filters: false,
    sort: true,
    pagination: false,
    stats: false,
    create: true,
    update: true,
    delete: true,
  },
  filters: [],
};
