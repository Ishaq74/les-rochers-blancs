import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({ ActionError: class extends Error {} }));

import { saveGalleryImageInput } from "@/modules/gallery/validation";

describe("gallery admin validation", () => {
  it("accepte des traductions localisées pour une image", () => {
    const parsed = saveGalleryImageInput.parse({
      sectionKey: "rooms",
      imageUrl: "/images/fallback/room-suite.jpg",
      translations: [
        { locale: "fr", altText: "Chambre", caption: "Vue montagne" },
        { locale: "en", altText: "Room" },
      ],
    });
    expect(parsed.translations).toHaveLength(2);
    expect(parsed.isActive).toBe(true);
    expect(parsed.sortOrder).toBe(0);
  });

  it("rejette une langue non supportée", () => {
    expect(() => saveGalleryImageInput.parse({
      sectionKey: "rooms",
      imageUrl: "/images/fallback/room-suite.jpg",
      translations: [{ locale: "de", altText: "Zimmer" }],
    })).toThrow();
  });
});
