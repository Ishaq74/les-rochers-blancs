import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class extends Error {},
  defineAction: (definition: unknown) => definition,
}));
vi.mock('@/db', () => ({ db: {} }));

import { assertModuleCapabilityProviders } from '@/core/modules';
import {
  invoicingActions,
  invoicingCapabilities,
  invoicingCapabilityProviders,
  invoicingLoaders,
  invoicingModule,
} from '@/modules/invoicing';

describe('Invoicing module boundaries', () => {
  it('declares its identity and a valid provider contract', () => {
    expect(invoicingModule.id).toBe('invoicing');
    expect(invoicingModule.entity).toBe('invoice');
    expect(() => assertModuleCapabilityProviders(invoicingModule)).not.toThrow();
  });

  it('enables only the capabilities it implements', () => {
    expect(invoicingCapabilities).toMatchObject({
      content: true,
      localization: false,
      media: false,
      seo: false,
      taxonomy: false,
      publication: false,
      comments: false,
      moderation: false,
      cache: false,
      search: true,
    });
    for (const capability of Object.keys(invoicingCapabilities) as Array<keyof typeof invoicingCapabilities>) {
      if (invoicingCapabilities[capability]) expect(invoicingCapabilityProviders[capability]).toBeTruthy();
      else expect(invoicingCapabilityProviders[capability]).toBeUndefined();
    }
  });

  it('owns emission, corrections, numbering, reads and their schema', () => {
    for (const action of [
      'saveInvoice', 'issueInvoice', 'emitInvoiceDocument', 'deleteInvoice',
      'issueCreditNote', 'cancelInvoice', 'recordInvoiceSent', 'sendInvoiceByEmail',
      'saveQuote', 'convertQuoteToInvoice',
    ]) {
      expect(invoicingActions).toHaveProperty(action);
    }
    for (const loader of [
      'listAdminInvoices', 'getInvoice', 'getInvoiceSnapshot', 'getInvoiceEvents',
      'getInvoiceDocument', 'getInvoiceDocumentFiles',
      'getCreditNote', 'getCreditNotesForInvoice', 'getCreditNoteSnapshot', 'isInvoiceCancelled',
      'getInvoiceArchive', 'ensureInvoiceArchive', 'archiveInvoice',
    ]) {
      expect(invoicingLoaders).toHaveProperty(loader);
    }
    expect(invoicingModule.implementation.schema).toHaveProperty('invoiceSequences');
    expect(invoicingModule.implementation.schema).toHaveProperty('invoiceSnapshots');
    expect(invoicingModule.implementation.schema).toHaveProperty('invoiceEvents');
    expect(invoicingModule.implementation.schema).toHaveProperty('invoiceDocuments');
    expect(invoicingModule.implementation.schema).toHaveProperty('invoiceArchive');
    expect(invoicingModule.implementation.schema).toHaveProperty('creditNotes');
  });
});
