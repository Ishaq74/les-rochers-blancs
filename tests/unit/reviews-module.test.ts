import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/modules/reviews/components", () => ({}));
vi.mock("@/modules/reviews/components/cards", () => ({}));
vi.mock("@/modules/reviews/components/lists", () => ({}));
vi.mock("@/modules/reviews/components/ui", () => ({}));

import { assertModuleCapabilityProviders } from "@/core/modules";
import {
  reviewAdminResource,
  reviewCapabilities,
  reviewCapabilityProviders,
  reviewsModule,
  reviewPresentations,
} from "@/modules/reviews";

describe("Reviews module boundaries", () => {
  it("declares its identity and enabled capabilities", () => {
    expect(reviewsModule.id).toBe("reviews");
    expect(reviewsModule.entity).toBe("review");
    expect(reviewCapabilities.moderation).toBe(true);
    expect(reviewCapabilities.revisions).toBe(false);
    expect(() => assertModuleCapabilityProviders(reviewsModule)).not.toThrow();
  });

  it("has concrete providers only for enabled capabilities", () => {
    for (const capability of Object.keys(reviewCapabilities) as Array<keyof typeof reviewCapabilities>) {
      if (reviewCapabilities[capability]) expect(reviewCapabilityProviders[capability]).toBeTruthy();
      else expect(reviewCapabilityProviders[capability]).toBeUndefined();
    }
  });

  it("declares the presentation grammar", () => {
    expect(reviewPresentations.card).toContain("default");
    expect(reviewPresentations.ui).toContain("star-rating");
    expect(reviewPresentations.ui).toContain("review-form");
  });

  it("exposes the admin moderation resource", () => {
    expect(reviewAdminResource.management.update).toBe(true);
    expect(reviewAdminResource.filters.map((filter) => filter.id)).toEqual(["status", "target"]);
  });
});
