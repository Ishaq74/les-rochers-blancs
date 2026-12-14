import { describe, expect, it, vi } from "vitest";

vi.mock("astro:actions", () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock("@/db", () => ({ db: {} }));

import { assertModuleCapabilityProviders } from "@/core/modules";
import { buildAdminTableModel } from '@/core/admin-table';
import {
  guestRecordCapabilities,
  guestRecordCapabilityProviders,
  guestRecordsModule,
  clientTable,
  reservationTable,
  messageTable,
} from "@/modules/guest-records";
import { invoiceTable } from "@/modules/invoicing/admin";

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
    for (const table of [clientTable, reservationTable, messageTable]) {
      expect(typeof table.formatRow).toBe('function');
      expect(table.columns).toBeDefined();
    }
  });

  it("offers a journal row action on the invoice admin table", () => {
    const model = buildAdminTableModel({
      descriptor: invoiceTable,
      result: { items: [], total: 0, page: 1, totalPages: 1 },
      lang: 'fr',
      basePath: '/admin/invoices',
    });

    expect(model.rowActions).toContainEqual({ kind: 'journal', label: 'Journal' });
  });
});
