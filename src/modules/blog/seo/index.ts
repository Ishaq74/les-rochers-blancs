import type { Locale } from '@/lib/i18n';

interface PostForSeo {
  title?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  excerpt?: string | null;
  publishedAt?: Date | string | null;
}

export function blogPostJsonLd(
  post: PostForSeo,
  options: { title: string; slug: string; lang: Locale | string; origin: string },
): Record<string, unknown> {
  const headline = post.metaTitle || options.title;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline,
    description: post.metaDescription || post.excerpt || '',
    datePublished: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
    author: { '@type': 'Organization', name: 'Les Rochers Blancs' },
    publisher: { '@type': 'Organization', name: 'Les Rochers Blancs' },
    mainEntityOfPage: `${options.origin}/${options.lang}/blog/${options.slug}`,
  };
}
