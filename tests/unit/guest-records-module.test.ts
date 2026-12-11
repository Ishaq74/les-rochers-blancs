import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));

import { assertModuleCapabilityProviders } from "@/core/modules";
import {
  guestRecordCapabilities,
  guestRecordCapabilityProviders,
  guestRecordsModule,
  guestRecordAdminResources,
} from "@/modules/guest-records";

describe("Guest records module boundaries", () => {
  it("declares identity and enabled capabilities", () => {
    expect(guestRecordsModule.id).toBe("guest-records");
    expect(guestRecordsModule.entity).toBe("client");
    expect(() => assertModuleCapabilityProviders(guestRecordsModule)).not.toThrow();
  });

  it("has providers only for enabled capabilities", () => {
    for (const capability of Object.keys(guestRecordCapabilities) as Array<keyof typeof guestRecordCapabilities>) {
      if (guestRecordCapabilities[capability]) expect(guestRecordCapabilityProviders[capability]).toBeTruthy();
      else expect(guestRecordCapabilityProviders[capability]).toBeUndefined();
    }
  });

  it("lists all five admin resources", () => {
    expect(guestRecordAdminResources.map((resource) => resource.id)).toEqual([
      'client', 'reservation', 'invoice', 'quote', 'message',
    ]);
  });
});
