import { jsonLd, type JsonLd, type SeoContext } from '@/core/seo';

interface PostForSeo {
  title?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  excerpt?: string | null;
  publishedAt?: Date | string | null;
}

export function blogPostJsonLd(post: PostForSeo, options: SeoContext & { slug: string }): JsonLd {
  return jsonLd('BlogPosting', {
    headline: post.metaTitle || options.title,
    description: post.metaDescription || post.excerpt || '',
    datePublished: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
    author: { '@type': 'Organization', name: 'Les Rochers Blancs' },
    publisher: { '@type': 'Organization', name: 'Les Rochers Blancs' },
    mainEntityOfPage: `${options.origin}/${options.lang}/blog/${options.slug}`,
  });
}
