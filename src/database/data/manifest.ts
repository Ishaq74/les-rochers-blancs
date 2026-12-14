// Seed manifest — source de vérité pour l'ordre et le mapping data -> schéma.
// Chaque entrée lie un fichier de données à son export de schéma Drizzle.
// L'ordre du tableau respecte les dépendances de clés étrangères.

export interface SeedEntry {
  dataFile: string;
  schemaExport: string;
  label: string;
  // Clés naturelles de remplacement : un tableau externe = groupes en OR,
  // un groupe interne = colonnes en AND. Par défaut, les clés historiques
  // (id / slug / settingKey / sectionKey) sont utilisées telles quelles.
  naturalKeys?: readonly (readonly string[])[];
}

export const seedManifest: SeedEntry[] = [
  { dataFile: '01-users.data.ts', schemaExport: 'user', label: 'users' },
  { dataFile: '02-site-settings.data.ts', schemaExport: 'siteSettings', label: 'site settings' },
  { dataFile: '03-services.data.ts', schemaExport: 'services', label: 'services' },
  { dataFile: '03b-service-translations.data.ts', schemaExport: 'serviceTranslations', label: 'service translations' },
  { dataFile: '04-gallery-images.data.ts', schemaExport: 'galleryImages', label: 'gallery images' },
  { dataFile: '04b-gallery-image-translations.data.ts', schemaExport: 'galleryImageTranslations', label: 'gallery image translations' },
  { dataFile: '05-rooms.data.ts', schemaExport: 'rooms', label: 'rooms' },
  { dataFile: '05b-room-translations.data.ts', schemaExport: 'roomTranslations', label: 'room translations' },
  { dataFile: '06-room-extras.data.ts', schemaExport: 'roomExtras', label: 'room extras' },
  { dataFile: '06b-room-extra-translations.data.ts', schemaExport: 'roomExtraTranslations', label: 'room extra translations' },
  { dataFile: '07-openings.data.ts', schemaExport: 'openings', label: 'openings', naturalKeys: [['season', 'year']] },
  { dataFile: '07b-opening-translations.data.ts', schemaExport: 'openingTranslations', label: 'opening translations' },
  { dataFile: '08-partners.data.ts', schemaExport: 'partners', label: 'partners' },
  { dataFile: '09-restaurant-menus.data.ts', schemaExport: 'restaurantMenus', label: 'restaurant menus' },
  { dataFile: '09b-restaurant-menu-translations.data.ts', schemaExport: 'restaurantMenuTranslations', label: 'restaurant menu translations' },
  { dataFile: '0a-menu-categories.data.ts', schemaExport: 'menuCategories', label: 'menu categories' },
  { dataFile: '0b-menu-category-translations.data.ts', schemaExport: 'menuCategoryTranslations', label: 'menu category translations' },
  { dataFile: '0c-menu-items.data.ts', schemaExport: 'menuItems', label: 'menu items' },
  { dataFile: '0d-menu-item-translations.data.ts', schemaExport: 'menuItemTranslations', label: 'menu item translations' },
  { dataFile: '0e-theme-settings.data.ts', schemaExport: 'themeSettings', label: 'theme settings' },
  { dataFile: '0f-cms-content.data.ts', schemaExport: 'cmsContent', label: 'cms content', naturalKeys: [['sectionKey', 'fieldKey']] },
  { dataFile: '0g-legal-pages.data.ts', schemaExport: 'pages', label: 'legal page', naturalKeys: [['slug']] },
  { dataFile: '0h-legal-page-sections.data.ts', schemaExport: 'pageSections', label: 'legal page sections', naturalKeys: [['pageSlug', 'sectionKey']] },
  { dataFile: '0i-legal-cms.data.ts', schemaExport: 'cmsContent', label: 'legal CMS content', naturalKeys: [['sectionKey']] },
  { dataFile: '11-blog-categories.data.ts', schemaExport: 'blogCategories', label: 'blog categories' },
  { dataFile: '11b-blog-category-translations.data.ts', schemaExport: 'blogCategoryTranslations', label: 'blog category translations' },
  { dataFile: '13-blog-posts.data.ts', schemaExport: 'blogPosts', label: 'blog posts' },
  { dataFile: '13b-blog-post-translations.data.ts', schemaExport: 'blogPostTranslations', label: 'blog post translations' },
  { dataFile: '14-blog-post-categories.data.ts', schemaExport: 'blogPostCategories', label: 'blog post categories' },
  { dataFile: '16-blog-comments.data.ts', schemaExport: 'comments', label: 'blog comments' },
  { dataFile: '17-blog-reviews.data.ts', schemaExport: 'postReviews', label: 'blog reviews' },
  { dataFile: '17b-blog-review-helpful.data.ts', schemaExport: 'postReviewHelpfulVotes', label: 'review helpful votes' },
  { dataFile: '18-blog-reactions.data.ts', schemaExport: 'postReactions', label: 'blog reactions' },
];
