/** Propriétaire unique de l'ordre des sections publiques et des entrées admin. */
export const HOME_SECTION_KEYS = [
  'hero',
  'openings',
  'rooms',
  'restaurant',
  'menu',
  'partners',
  'access',
  'contact',
] as const;

export type HomeSectionKey = (typeof HOME_SECTION_KEYS)[number];

export function isHomeSectionKey(value: string): value is HomeSectionKey {
  return (HOME_SECTION_KEYS as readonly string[]).includes(value);
}

export interface AdminNavItem {
  key: string;
  href?: string;
  icon?: string;
  type?: 'divider';
}

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { key: 'dashboard', href: '/admin', icon: 'layout-dashboard' },
  { key: 'divider-hotel', type: 'divider' },
  { key: 'hotel', href: '/admin/hotel', icon: 'building-2' },
  { key: 'rooms', href: '/admin/rooms', icon: 'bed' },
  { key: 'restaurant', href: '/admin/restaurant', icon: 'chef-hat' },
  { key: 'menu', href: '/admin/menus', icon: 'utensils' },
  { key: 'openings', href: '/admin/openings', icon: 'calendar' },
  { key: 'partners', href: '/admin/partners', icon: 'handshake' },
  { key: 'divider-cms', type: 'divider' },
  { key: 'pages', href: '/admin/cms', icon: 'file-stack' },
  { key: 'media', href: '/admin/media', icon: 'image' },
  { key: 'gallery', href: '/admin/gallery', icon: 'image' },
  { key: 'divider-blog', type: 'divider' },
  { key: 'blog', href: '/admin/blog', icon: 'pen-line' },
  { key: 'blog-categories', href: '/admin/blog-categories', icon: 'tag' },
  { key: 'comments', href: '/admin/comments', icon: 'message-circle' },
  { key: 'reviews', href: '/admin/reviews', icon: 'star' },
  { key: 'divider-business', type: 'divider' },
  { key: 'clients', href: '/admin/clients', icon: 'users' },
  { key: 'reservations', href: '/admin/reservations', icon: 'calendar-check' },
  { key: 'messages', href: '/admin/messages', icon: 'mail' },
  { key: 'divider-finance', type: 'divider' },
  { key: 'quotes', href: '/admin/quotes', icon: 'file-check' },
  { key: 'invoices', href: '/admin/invoices', icon: 'file-text' },
  { key: 'divider-config', type: 'divider' },
  { key: 'theme', href: '/admin/theme', icon: 'palette' },
  { key: 'settings', href: '/admin/settings', icon: 'settings' },
];

/** Clés i18n des libellés de la navigation administrative, indexées par `AdminNavItem.key`. */
export const ADMIN_NAV_LABEL_KEYS: Readonly<Record<string, string>> = {
  dashboard: 'adminLayout.nav.dashboard',
  rooms: 'nav.rooms',
  menu: 'adminLayout.nav.menu',
  openings: 'openings.sectionLabel',
  partners: 'partners.sectionLabel',
  hotel: 'adminLayout.nav.hotel',
  restaurant: 'adminLayout.nav.restaurant',
  reservations: 'reservations.title',
  clients: 'clients.title',
  invoices: 'invoices.title',
  quotes: 'quotes.title',
  messages: 'messages.title',
  blog: 'blog.title',
  'blog-categories': 'adminLayout.nav.blogCategories',
  comments: 'comments.title',
  reviews: 'reviews.title',
  pages: 'adminLayout.nav.pages',
  media: 'media.title',
  gallery: 'adminLayout.nav.gallery',
  theme: 'theme.title',
  settings: 'settings.title',
  'divider-hotel': 'adminLayout.nav.dividerHotel',
  'divider-cms': 'adminLayout.nav.dividerCms',
  'divider-blog': 'adminLayout.nav.dividerBlog',
  'divider-business': 'adminLayout.nav.dividerBusiness',
  'divider-finance': 'adminLayout.nav.dividerFinance',
  'divider-config': 'adminLayout.nav.dividerConfig',
};
