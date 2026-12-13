export const contentAdmin = {
  resources: ['pages', 'media', 'hotel', 'restaurant', 'menus', 'openings', 'partners', 'theme', 'settings'] as const,
} as const;
export { contentAdminResource } from './resource';
export { cmsPageTable } from './columns';
