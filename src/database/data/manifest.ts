// Seed manifest — source de vérité pour l'ordre et le mapping data -> schéma.
// Chaque entrée lie un fichier de données à son export de schéma Drizzle.
// L'ordre du tableau respecte les dépendances de clés étrangères.

export interface SeedEntry {
  dataFile: string;
  schemaExport: string;
  label: string;
}

export const seedManifest: SeedEntry[] = [
  { dataFile: '01-users.data.ts', schemaExport: 'user', label: 'users' },
  { dataFile: '02-site-settings.data.ts', schemaExport: 'siteSettings', label: 'site settings' },
  { dataFile: '03-services.data.ts', schemaExport: 'services', label: 'services' },
  { dataFile: '03b-service-translations.data.ts', schemaExport: 'serviceTranslations', label: 'service translations' },
  { dataFile: '04-gallery-images.data.ts', schemaExport: 'galleryImages', label: 'gallery images' },
  { dataFile: '04b-gallery-image-translations.data.ts', schemaExport: 'galleryImageTranslations', label: 'gallery image translations' },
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
