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
  clientTable,
  reservationTable,
  invoiceTable,
  quoteTable,
  messageTable,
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

  it("exposes one admin table descriptor per admin screen", () => {
    for (const table of [clientTable, reservationTable, invoiceTable, quoteTable, messageTable]) {
      expect(typeof table.formatRow).toBe('function');
      expect(table.columns).toBeDefined();
    }
  });
});
