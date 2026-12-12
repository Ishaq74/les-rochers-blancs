import { contentJsonLd, type JsonLd, type SeoContent } from '@/core/seo';

interface PostForSeo {
  title?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  excerpt?: string | null;
  publishedAt?: Date | string | null;
}

export function blogPostJsonLd(post: PostForSeo, options: SeoContent & { slug: string }): JsonLd {
  return contentJsonLd(options, {
    type: 'BlogPosting',
    path: `/blog/${options.slug}`,
    urlKey: 'mainEntityOfPage',
    identityKeys: ['author', 'publisher'],
    fields: {
      headline: post.metaTitle || options.title,
      description: post.metaDescription || post.excerpt || '',
      datePublished: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
    },
  });
}
