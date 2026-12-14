import { describe, expect, it, vi } from 'vitest';

vi.mock('astro:actions', () => ({
  ActionError: class ActionError extends Error {
    code: string;
    constructor(input: { code: string; message: string }) {
      super(input.message);
      this.code = input.code;
    }
  },
  defineAction: (definition: unknown) => definition,
}));

import * as schema from '@/db/schema';
import {
  appendInvoiceEvent,
  issuedInvoiceContext,
  requireInvoice,
} from '@/modules/invoicing/actions/invoice-context';

const issued = {
  id: 'invoice-1', invoiceNumber: 'F-2026-001', status: 'sent', issueDate: '2026-01-05',
};
const draft = { ...issued, id: 'invoice-2', invoiceNumber: 'DRAFT-2', status: 'draft' };
const snapshot = { data: { number: 'F-2026-001' } };

function fakeTx(invoice: unknown = issued, withSnapshot = true) {
  const events: Array<Record<string, unknown>> = [];
  const tx = {
    select: () => ({
      from: (table: unknown) => ({
        where: async () => table === schema.invoices
          ? (invoice ? [invoice] : [])
          : (withSnapshot ? [snapshot] : []),
      }),
    }),
    insert: (table: unknown) => ({
      values: (values: Record<string, unknown>) => {
        if (table === schema.invoiceEvents) events.push(values);
        return Promise.resolve();
      },
    }),
  };
  return { tx, events };
}

describe('shared invoice context', () => {
  it('requires the expected lifecycle state and reports a missing invoice', async () => {
    await expect(requireInvoice(fakeTx().tx, 'invoice-1', 'issued')).resolves.toMatchObject(issued);
    await expect(requireInvoice(fakeTx(draft).tx, 'invoice-2', 'draft')).resolves.toMatchObject(draft);
    await expect(requireInvoice(fakeTx(null).tx, 'missing', 'issued')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(requireInvoice(fakeTx(draft).tx, 'invoice-2', 'issued')).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(requireInvoice(fakeTx(issued).tx, 'invoice-1', 'draft')).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('loads the issued invoice, its frozen snapshot and the authoritative document number', async () => {
    const context = await issuedInvoiceContext(fakeTx().tx, 'invoice-1');
    expect(context.invoice).toMatchObject(issued);
    expect(context.snapshotRow).toEqual(snapshot);
    expect(context.documentNumber).toBe('F-2026-001');
    await expect(issuedInvoiceContext(fakeTx(issued, false).tx, 'invoice-1')).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('appends a frozen event through the one journal writer', async () => {
    const { tx, events } = fakeTx();
    await appendInvoiceEvent(tx, {
      invoiceId: 'invoice-1',
      eventType: 'send_failed',
      occurredAt: '2026-01-05T10:00:00.000Z',
      documentNumber: 'F-2026-001',
      detail: 'SMTP unavailable',
    });
    expect(events).toEqual([{
      invoiceId: 'invoice-1',
      eventType: 'send_failed',
      occurredAt: new Date('2026-01-05T10:00:00.000Z'),
      documentNumber: 'F-2026-001',
      detail: 'SMTP unavailable',
    }]);
  });
});
