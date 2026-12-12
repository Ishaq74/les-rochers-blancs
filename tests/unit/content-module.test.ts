import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));

import { assertModuleCapabilityProviders } from "@/core/modules";
import {
  contentCapabilities,
  contentCapabilityProviders,
  contentModule,
  contentPresentations,
  homeJsonLd,
} from "@/modules/content";

describe("Content module boundaries", () => {
  it("declares identity and enabled capabilities", () => {
    expect(contentModule.id).toBe("content");
    expect(contentModule.entity).toBe("cms_content");
    expect(contentCapabilities.localization).toBe(true);
    expect(() => assertModuleCapabilityProviders(contentModule)).not.toThrow();
    expect(typeof homeJsonLd).toBe("function");
  });

  it("has providers only for enabled capabilities", () => {
    for (const capability of Object.keys(contentCapabilities) as Array<keyof typeof contentCapabilities>) {
      if (contentCapabilities[capability]) expect(contentCapabilityProviders[capability]).toBeTruthy();
      else expect(contentCapabilityProviders[capability]).toBeUndefined();
    }
  });

  it("declares the section presentation grammar", () => {
    expect(contentPresentations.list).toContain('default');
    expect(contentPresentations.ui).toContain('opening-hours');
  });
});
