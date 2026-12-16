import { afterEach, describe, expect, it } from "vitest";
import {
  SITEMAP_CACHE_CONTROL,
  SITEMAP_CONTENT_TYPE,
  buildSitemapIndexXml,
  buildUrlSetXml,
  escapeXml,
  normalizeLastmod,
  sitemapUrl,
} from "@/pages/sitemap-index.xml";
import {
  collectSitemapEntries,
  type SitemapBlogSource,
} from "@/pages/sitemap-0.xml";
import {
  ROBOTS_CACHE_CONTROL,
  ROBOTS_CONTENT_TYPE,
  buildRobotsTxt,
} from "@/pages/robots.txt";

const ORIGIN = "https://lesrochersblancs.fr";

const originalSiteUrl = process.env.SITE_URL;
afterEach(() => {
  if (originalSiteUrl === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = originalSiteUrl;
});

function fakeSource(posts: Array<{ slug: string; updatedAt?: string }> = [
  { slug: "semnoz", updatedAt: "2026-12-01T10:00:00Z" },
]): SitemapBlogSource {
  return {
    async listPublishedPosts({ locale, page = 1, limit = 1000 }) {
      expect(locale).toMatch(/^(fr|en|ar|zh)$/);
      expect(limit).toBeGreaterThanOrEqual(1000);
      return {
        items: page === 1 ? posts : [],
        total: posts.length,
        page,
        totalPages: 1,
      };
    },
    async listCategories() {
      return [{ slug: "hotel" }];
    },
  };
}

describe("sitemap routes", () => {
  it("builds absolute URLs from the configured origin only", () => {
    expect(sitemapUrl(ORIGIN, "/fr/blog")).toBe(`${ORIGIN}/fr/blog`);
    expect(sitemapUrl(`${ORIGIN}/`, "/fr/")).toBe(`${ORIGIN}/fr/`);
    expect(sitemapUrl(ORIGIN, "sitemap-0.xml")).toBe(`${ORIGIN}/sitemap-0.xml`);
    expect(buildSitemapIndexXml(ORIGIN)).not.toContain("localhost");
  });

  it("escapes XML and drops invalid lastmod values", () => {
    expect(escapeXml(`/fr/blog/a&b?c="d"`)).toBe(`/fr/blog/a&amp;b?c=&quot;d&quot;`);
    expect(normalizeLastmod("2026-12-01T10:00:00Z")).toBe("2026-12-01T10:00:00.000Z");
    expect(normalizeLastmod("not-a-date")).toBeUndefined();
    expect(normalizeLastmod(null)).toBeUndefined();
  });

  it("emits a non-empty sitemap index pointing at the XML file", () => {
    const xml = buildSitemapIndexXml(ORIGIN);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain(`<loc>${ORIGIN}/sitemap-0.xml</loc>`);
    expect(xml.match(/<sitemap>/g)).toHaveLength(1);
  });

  it("emits one localized URL with fr/en/ar/zh alternates and lastmod", () => {
    const xml = buildUrlSetXml(ORIGIN, [
      { path: "/fr/blog/semnoz", lastmod: "2026-12-01T10:00:00Z" },
    ]);
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain(`<loc>${ORIGIN}/fr/blog/semnoz</loc>`);
    for (const locale of ["fr", "en", "ar", "zh"]) {
      expect(xml).toContain(
        `<xhtml:link rel="alternate" hreflang="${locale}" href="${ORIGIN}/${locale}/blog/semnoz" />`,
      );
    }
    expect(xml).toContain("<lastmod>2026-12-01T10:00:00.000Z</lastmod>");
    expect(xml.match(/<url>/g)).toHaveLength(1);
  });

  it("points every home-page alternate at its own localized URL", () => {
    const xml = buildUrlSetXml(ORIGIN, [{ path: "/fr/" }]);
    expect(xml).toContain(`<loc>${ORIGIN}/fr/</loc>`);
    for (const locale of ["fr", "en", "ar", "zh"]) {
      expect(xml).toContain(
        `<xhtml:link rel="alternate" hreflang="${locale}" href="${ORIGIN}/${locale}/" />`,
      );
    }
  });

  it("normalizes locale paths and never emits duplicate alternates", () => {
    const xml = buildUrlSetXml(
      ORIGIN,
      [{ path: "/fr//gallery" }],
      ["fr", "fr", "en"] as Array<"fr" | "en">,
    );
    expect(xml).toContain(
      `<xhtml:link rel="alternate" hreflang="fr" href="${ORIGIN}/fr/gallery" />`,
    );
    expect(xml).toContain(
      `<xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}/en/gallery" />`,
    );
    expect(xml.match(/hreflang="fr"/g)).toHaveLength(1);
  });

  it("deduplicates identical paths", () => {
    const xml = buildUrlSetXml(ORIGIN, [
      { path: "/fr/gallery" },
      { path: "/fr/gallery" },
    ]);
    expect(xml.match(/<url>/g)).toHaveLength(1);
  });

  it("collects home, blog, categories and posts for every locale", async () => {
    const entries = await collectSitemapEntries(fakeSource());
    const paths = entries.map((entry) => entry.path);

    for (const locale of ["fr", "en", "ar", "zh"]) {
      expect(paths).toContain(`/${locale}/`);
      expect(paths).toContain(`/${locale}/blog`);
      expect(paths).toContain(`/${locale}/gallery`);
      expect(paths).toContain(`/${locale}/legal`);
      expect(paths).toContain(`/${locale}/blog/hotel`);
      expect(paths).toContain(`/${locale}/blog/semnoz`);
    }
    expect(paths).toHaveLength(24);
    expect(entries.find((entry) => entry.path === "/fr/blog/semnoz")?.lastmod).toBe(
      "2026-12-01T10:00:00Z",
    );
  });

  it("excludes admin, auth, account and api paths from the collected set", async () => {
    const entries = await collectSitemapEntries(fakeSource());
    expect(entries.map((entry) => entry.path).some((path) =>
      /\/admin|\/auth|\/compte|\/api/.test(path),
    )).toBe(false);
  });

  it("serves XML with a revalidation cache policy", async () => {
    process.env.SITE_URL = ORIGIN;
    const { GET } = await import("@/pages/sitemap-index.xml");
    const response = GET();
    expect(response.headers.get("Content-Type")).toBe(SITEMAP_CONTENT_TYPE);
    expect(response.headers.get("Cache-Control")).toBe(SITEMAP_CACHE_CONTROL);
    expect(await response.text()).toContain(`${ORIGIN}/sitemap-0.xml`);
  });
});

describe("robots.txt route", () => {
  it("uses the deployment origin and disallows private areas", () => {
    const origin = "https://example.test";
    const robots = buildRobotsTxt(origin);
    expect(robots).toContain(`Sitemap: ${origin}/sitemap-index.xml`);
    expect(robots).not.toContain("lesrochersblancs.fr");
    for (const path of ["/admin", "/api", "/compte", "/auth"]) {
      expect(robots).toContain(`Disallow: ${path}`);
    }
    expect(robots).toContain("Allow: /");
  });

  it("serves plain text with a revalidation cache policy", async () => {
    process.env.SITE_URL = ORIGIN;
    const { GET } = await import("@/pages/robots.txt");
    const response = GET();
    expect(response.headers.get("Content-Type")).toBe(ROBOTS_CONTENT_TYPE);
    expect(response.headers.get("Cache-Control")).toBe(ROBOTS_CACHE_CONTROL);
    expect(await response.text()).toContain(`Sitemap: ${ORIGIN}/sitemap-index.xml`);
  });
});
