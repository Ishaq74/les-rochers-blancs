import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/modules/booking/components", () => ({}));
vi.mock("@/modules/booking/components/ui", () => ({}));
vi.mock("@/modules/booking/components/admin", () => ({}));

import { assertModuleCapabilityProviders } from "@/core/modules";
import {
  bookingCapabilities,
  bookingCapabilityProviders,
  bookingModule,
  parseBookingSections,
  resolveBookingUrl,
} from "@/modules/booking";

describe("Booking module boundaries", () => {
  it("declares identity and enabled capabilities", () => {
    expect(bookingModule.id).toBe("booking");
    expect(bookingModule.entity).toBe("booking_link");
    expect(() => assertModuleCapabilityProviders(bookingModule)).not.toThrow();
  });

  it("has providers only for enabled capabilities", () => {
    for (const capability of Object.keys(bookingCapabilities) as Array<keyof typeof bookingCapabilities>) {
      if (bookingCapabilities[capability]) expect(bookingCapabilityProviders[capability]).toBeTruthy();
      else expect(bookingCapabilityProviders[capability]).toBeUndefined();
    }
  });

  it("parses configured sections and enables hero and rooms by default", () => {
    expect(parseBookingSections(undefined)).toEqual(["hero", "rooms"]);
    expect(parseBookingSections("hero,rooms")).toEqual(["hero", "rooms"]);
    expect(parseBookingSections(" hero , legal ")).toEqual(["hero", "legal"]);
  });

  it("resolves a locale URL then falls back to the default one", () => {
    expect(resolveBookingUrl({ fr: "https://ex.fr", en: "https://ex.fr/en" }, "en")).toBe("https://ex.fr/en");
    expect(resolveBookingUrl({ fr: "https://ex.fr" }, "ar")).toBe("https://ex.fr");
    expect(resolveBookingUrl({}, "zh")).toBeNull();
  });
});
