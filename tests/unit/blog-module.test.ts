import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/modules/blog/components", () => ({}));
vi.mock("@/modules/blog/components/cards", () => ({}));
vi.mock("@/modules/blog/components/lists", () => ({}));
vi.mock("@/modules/blog/components/single", () => ({}));
vi.mock("@/modules/blog/components/ui", () => ({}));

import { assertModuleCapabilityProviders } from "@/core/modules";
import {
  blogCapabilities,
  blogCapabilityProviders,
  blogModule,
  blogPostAdminResource,
  blogPresentations,
  BLOG_REACTION_TYPES,
  blogPostJsonLd,
} from "@/modules/blog";

describe("Blog module boundaries", () => {
  it("declares its identity and enabled capabilities", () => {
    expect(blogModule.id).toBe("blog");
    expect(blogModule.entity).toBe("blog_post");
    expect(blogCapabilities).toMatchObject({
      content: true,
      localization: true,
      media: true,
      seo: true,
      taxonomy: true,
      publication: true,
      comments: true,
      moderation: true,
      cache: true,
      search: false,
    });
  });

  it("provides a concrete provider for every enabled capability", () => {
    expect(() => assertModuleCapabilityProviders(blogModule)).not.toThrow();
    for (const capability of Object.keys(blogCapabilities) as Array<keyof typeof blogCapabilities>) {
      if (blogCapabilities[capability]) expect(blogCapabilityProviders[capability]).toBeTruthy();
    }
  });

  it("declares the card/list/single/ui presentation grammar", () => {
    expect(blogPresentations.card).toContain("default");
    expect(blogPresentations.list).toContain("category");
    expect(blogPresentations.single).toContain("default");
    expect(blogPresentations.single).toContain("engagement");
    expect(blogPresentations.ui).toContain("meta");
    expect(blogPresentations.ui).toContain("comment-form");
    expect(blogPresentations.ui).toContain("comment-thread");
    expect(blogPresentations.card).toEqual(
      expect.arrayContaining(["compact", "featured", "horizontal"]),
    );
    expect(blogPresentations.list).toEqual(expect.arrayContaining(["dense", "search"]));
    expect(blogPresentations.single).toContain("reader");
    expect(blogPresentations.ui).toEqual(expect.arrayContaining(["view-toggle", "reader-toggle", "search-form"]));
  });

  it("defines one reaction per visitor", () => {
    expect(BLOG_REACTION_TYPES).toEqual(["LIKE", "LOVE", "FIRE", "CLAP"]);
  });

  it("exposes its SEO builder through the module barrel", () => {
    expect(typeof blogPostJsonLd).toBe("function");
  });

  it("exposes a typed admin resource matching the admin screens", () => {
    expect(blogPostAdminResource.management).toEqual({
      list: true,
      search: true,
      filters: true,
      sort: false,
      pagination: true,
      stats: true,
      create: true,
      update: true,
      delete: true,
    });
    expect(blogPostAdminResource.filters.map((filter) => filter.id)).toEqual([
      "search",
      "status",
      "category",
      "locale",
    ]);
  });
});
