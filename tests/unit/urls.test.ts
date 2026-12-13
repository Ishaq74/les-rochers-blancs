import { describe, expect, it } from "vitest";
import { resolveAssetUrl } from "@/core/urls";

describe("resolveAssetUrl", () => {
  it("préfixe les chemins locaux par l'origine", () => {
    expect(resolveAssetUrl("/images/fallback/room-suite.jpg", "https://exemple.fr"))
      .toBe("https://exemple.fr/images/fallback/room-suite.jpg");
  });

  it("laisse les URLs absolues intactes", () => {
    expect(resolveAssetUrl("https://cdn.exemple.fr/photo.jpg", "https://exemple.fr"))
      .toBe("https://cdn.exemple.fr/photo.jpg");
    expect(resolveAssetUrl("http://legacy.exemple.fr/photo.jpg", "https://exemple.fr"))
      .toBe("http://legacy.exemple.fr/photo.jpg");
  });

  it("laisse les autres valeurs telles quelles", () => {
    expect(resolveAssetUrl("photo.jpg", "https://exemple.fr")).toBe("photo.jpg");
  });
});
