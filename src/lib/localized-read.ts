import { and, asc, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db as defaultDb } from "@/db";
import * as schema from "@/db/schema";
import { cms } from "@/lib/settings";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/catalogue";

type Database = typeof defaultDb;

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (character) => "\\" + character);
}

export function resolveLocale(locale: string): Locale {
  const normalized = locale.split("-")[0];
  return LOCALES.includes(normalized as Locale) ? (normalized as Locale) : DEFAULT_LOCALE;
}

export function pickTranslation<T extends { locale: string }>(
  translations: T[],
  locale: string,
): T | undefined {
  const resolved = resolveLocale(locale);
  return (
    translations.find((item) => item.locale === resolved) ??
    translations.find((item) => item.locale === DEFAULT_LOCALE)
  );
}

export function paginate(page: number, limit: number) {
  return { offset: (page - 1) * limit, limit };
}

export function createLocalizedRead(database: Database = defaultDb) {
  return {
    async listPublishedPosts(options: {
      locale: string;
      page?: number;
      limit?: number;
      search?: string;
    }) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const escaped = options.search ? escapeLikePattern(options.search.trim()) : undefined;
      const published = eq(schema.blogPosts.isPublished, true);

      let condition = published;
      if (escaped) {
        const matches = await database
          .select({ postId: schema.blogPostTranslations.postId })
          .from(schema.blogPostTranslations)
          .where(ilike(schema.blogPostTranslations.title, `%${escaped}%`));
        const slugMatch = ilike(schema.blogPosts.slug, `%${escaped}%`);
        condition = and(
          published,
          matches.length > 0
            ? or(slugMatch, inArray(schema.blogPosts.id, matches.map((row) => row.postId)))
            : slugMatch,
        );
      }

      const rows = await database
        .select()
        .from(schema.blogPosts)
        .where(condition)
        .orderBy(desc(schema.blogPosts.publishedAt))
        .limit(limit)
        .offset(offset);
      const translations = await database.select().from(schema.blogPostTranslations);
      const [total] = await database.select({ value: count() }).from(schema.blogPosts).where(condition);

      return {
        items: rows.map((row) => {
          const translation = pickTranslation(
            translations.filter((item) => item.postId === row.id),
            options.locale,
          );
          return {
            ...row,
            title: translation?.title ?? "",
            excerpt: translation?.excerpt ?? "",
            content: translation?.content ?? "",
          };
        }),
        total: total.value,
        page,
        totalPages: Math.ceil(total.value / limit),
      };
    },

    async getPublishedPostBySlug(slug: string, locale: string) {
      const [post] = await database
        .select()
        .from(schema.blogPosts)
        .where(and(eq(schema.blogPosts.slug, slug), eq(schema.blogPosts.isPublished, true)));
      if (!post) return null;

      await database
        .update(schema.blogPosts)
        .set({ viewsCount: sql`${schema.blogPosts.viewsCount} + 1` })
        .where(eq(schema.blogPosts.id, post.id));

      const translations = await database
        .select()
        .from(schema.blogPostTranslations)
        .where(eq(schema.blogPostTranslations.postId, post.id));
      const translation = pickTranslation(translations, locale);

      return {
        ...post,
        title: translation?.title ?? "",
        excerpt: translation?.excerpt ?? "",
        content: translation?.content ?? "",
        metaTitle: translation?.metaTitle ?? translation?.title ?? "",
        metaDescription: translation?.metaDescription ?? translation?.excerpt ?? "",
      };
    },

    async listServices() {
      const rows = await database
        .select()
        .from(schema.services)
        .orderBy(asc(schema.services.sortOrder));
      const translations = await database.select().from(schema.serviceTranslations);
      return rows.map((row) => ({
        ...row,
        translations: translations.filter((item) => item.serviceId === row.id),
      }));
    },

    sectionText(section: string, field: string, locale: Locale, fallback?: string) {
      return cms(section, field, locale, fallback);
    },
  };
}

export const localizedRead = createLocalizedRead();
