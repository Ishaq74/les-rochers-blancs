import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/modules/services/components", () => ({}));
vi.mock("@/modules/services/components/cards", () => ({}));
vi.mock("@/modules/services/components/lists", () => ({}));
vi.mock("@/modules/services/components/single", () => ({}));
vi.mock("@/modules/services/components/ui", () => ({}));

import { assertModuleCapabilityProviders } from "@/core/modules";
import { servicesModule, servicesPresentations, serviceJsonLd, serviceListJsonLd } from "@/modules/services";
import { servicesCapabilities } from "@/modules/services/capabilities";

describe("Services module boundaries", () => {
  it("declares its identity and enabled capabilities", () => {
    expect(servicesModule.id).toBe("services");
    expect(servicesModule.entity).toBe("service");
    expect(() => assertModuleCapabilityProviders(servicesModule)).not.toThrow();
    expect(servicesCapabilities.search).toBe(true);
    expect(typeof serviceJsonLd).toBe("function");
    expect(typeof serviceListJsonLd).toBe("function");
  });

  it("declares the card/list/single presentation grammar", () => {
    expect(servicesPresentations.card).toContain("default");
    expect(servicesPresentations.list).toContain("default");
    expect(servicesPresentations.single).toContain("default");
    expect(servicesPresentations.single).toContain("content");
    expect(servicesPresentations.single).toContain("cocoon");
    expect(servicesPresentations.card).toEqual(
      expect.arrayContaining(["default", "horizontal"]),
    );
    expect(servicesPresentations.list).toEqual(["default"]);
    expect(servicesPresentations.single).toContain("reader");
    expect(servicesPresentations.ui).toEqual(expect.arrayContaining(["view-toggle", "reader-toggle", "search-form"]));
  });
});
