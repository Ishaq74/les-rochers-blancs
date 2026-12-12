import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/modules/gallery/components", () => ({}));
vi.mock("@/modules/gallery/components/lists", () => ({}));
vi.mock("@/modules/gallery/components/single", () => ({}));
vi.mock("@/modules/gallery/components/ui", () => ({}));

import { assertModuleCapabilityProviders } from "@/core/modules";
import {
  galleryCapabilities,
  galleryCapabilityProviders,
  galleryModule,
  galleryPresentations,
  galleryJsonLd,
} from "@/modules/gallery";

describe("Gallery module boundaries", () => {
  it("exposes its SEO builder through the module barrel", () => {
    expect(typeof galleryJsonLd).toBe("function");
  });

  it("declares identity and enabled capabilities", () => {
    expect(galleryModule.id).toBe("gallery");
    expect(galleryModule.entity).toBe("gallery_image");
    expect(galleryCapabilities.media).toBe(true);
    expect(() => assertModuleCapabilityProviders(galleryModule)).not.toThrow();
  });

  it("has providers only for enabled capabilities", () => {
    for (const capability of Object.keys(galleryCapabilities) as Array<keyof typeof galleryCapabilities>) {
      if (galleryCapabilities[capability]) expect(galleryCapabilityProviders[capability]).toBeTruthy();
      else expect(galleryCapabilityProviders[capability]).toBeUndefined();
    }
  });

  it("declares the presentation grammar", () => {
    expect(galleryPresentations.list).toContain("default");
    expect(galleryPresentations.single).toContain("default");
  });
});
