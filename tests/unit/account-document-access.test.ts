import { describe, expect, it, vi } from 'vitest';

import { AccountDocumentError, createAccountDocuments } from '@/modules/account/documents';

const user = { id: 'u1', email: 'camille@example.test', name: 'Camille' };
const own = { id: '11111111-1111-4111-8111-111111111111', clientId: 'c1' };
const other = { id: '22222222-2222-4222-8222-222222222222', clientId: 'c2' };
const download = {
  invoiceId: own.id,
  number: 'F-2026-001',
  filename: 'F-2026-001.pdf',
  contentType: 'application/pdf',
  bytes: Uint8Array.from([37, 80, 68, 70]),
  xml: Uint8Array.from([]),
};

function harness(invoices: Record<string, { id: string; clientId: string } | null> = {}) {
  const access: Array<Record<string, unknown>> = [];
  const dependencies = {
    resolveCustomer: vi.fn(async () => ({ id: 'c1' })),
    getInvoice: vi.fn(async (id: string) => invoices[id] ?? null),
    getDownload: vi.fn(async () => download),
    recordAccess: vi.fn(async (entry: Record<string, unknown>) => {
      access.push(entry);
      return entry;
    }),
  };
  return { ...dependencies, access, documents: createAccountDocuments(dependencies) };
}

describe('account-scoped invoice download', () => {
  it('gives an Account the document of its own Customer and journals the access', async () => {
    const h = harness({ [own.id]: own });

    await expect(h.documents.downloadOwnInvoice(user, own.id)).resolves.toBe(download);
    expect(h.getDownload).toHaveBeenCalledWith(own.id);
    expect(h.access).toEqual([{
      accountId: 'u1', customerId: 'c1', invoiceId: own.id, outcome: 'granted',
    }]);
  });

  it('never reads a document belonging to another Customer', async () => {
    const h = harness({ [other.id]: other });

    await expect(h.documents.downloadOwnInvoice(user, other.id))
      .rejects.toBeInstanceOf(AccountDocumentError);
    expect(h.getDownload).not.toHaveBeenCalled();
    expect(h.access).toEqual([{
      accountId: 'u1', customerId: 'c1', invoiceId: other.id, outcome: 'denied',
    }]);
  });

  it('denies an Account with no resolved Customer without looking up any invoice', async () => {
    const h = harness({ [own.id]: own });
    h.resolveCustomer.mockResolvedValue(null);

    try {
      await h.documents.downloadOwnInvoice(user, own.id);
      throw new Error('expected a denial');
    } catch (error) {
      expect(error).toBeInstanceOf(AccountDocumentError);
      expect((error as AccountDocumentError).code).toBe('NO_CUSTOMER');
    }
    expect(h.getInvoice).not.toHaveBeenCalled();
    expect(h.access).toEqual([{
      accountId: 'u1', customerId: null, invoiceId: own.id, outcome: 'denied',
    }]);
  });

  it('journals a missing emitted document as a denied access', async () => {
    const h = harness({ [own.id]: own });
    h.getDownload.mockResolvedValue(null);

    await expect(h.documents.downloadOwnInvoice(user, own.id))
      .rejects.toMatchObject({ code: 'NO_DOCUMENT' });
    expect(h.access).toEqual([{
      accountId: 'u1', customerId: 'c1', invoiceId: own.id, outcome: 'denied',
    }]);
  });
});
