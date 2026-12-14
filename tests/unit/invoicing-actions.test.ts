import { beforeEach, describe, expect, it, vi } from 'vitest';

type Row = Record<string, unknown>;
type Table = unknown;

const state = vi.hoisted(() => ({
  rows: new Map<Table, Row[]>(),
  changes: [] as string[],
  sequence: 0,
}));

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

vi.mock('@/core/freshness', () => ({
  freshness: { declareChange: (scope: string) => { state.changes.push(scope); } },
}));

vi.mock('@/db', () => {
  const rowsFor = (table: Table): Row[] => {
    if (!state.rows.has(table)) state.rows.set(table, []);
    return state.rows.get(table)!;
  };

  const thenable = (value: Row[]) => ({
    returning: () => Promise.resolve(value),
    where: () => thenable(value),
    onConflictDoUpdate: () => thenable(value),
    then: (resolve: (rows: Row[]) => unknown, reject?: (error: unknown) => unknown) =>
      Promise.resolve(value).then(resolve, reject),
  });

  const insert = (table: Table) => ({
    values(values: Row | Row[]) {
      const inserted = (Array.isArray(values) ? values : [values]).map((row) => ({
        id: `generated-${++state.sequence}`, ...row,
      }));
      if (table && (table as { name?: string }).name === 'invoice_sequences') {
        const existing = rowsFor(table).find((row) => row.series === inserted[0].series && row.year === inserted[0].year);
        if (existing) {
          existing.lastNumber = Number(existing.lastNumber) + 1;
          return thenable([{ lastNumber: existing.lastNumber }]);
        }
        const row = { lastNumber: 1, ...inserted[0] };
        rowsFor(table).push(row);
        return thenable([{ lastNumber: row.lastNumber }]);
      }
      rowsFor(table).push(...inserted);
      return thenable(inserted);
    },
  });

  const update = (table: Table) => ({
    set(values: Row) {
      const rows = rowsFor(table);
      for (const row of rows) Object.assign(row, values);
      return thenable(rows);
    },
  });

  const db = {
    insert,
    update,
    delete: (table: Table) => ({
      where: () => { rowsFor(table).length = 0; return thenable([]); },
    }),
    select: () => ({
      from: (table: Table) => ({ where: () => thenable(rowsFor(table)) }),
    }),
    transaction: async (fn: (tx: typeof db) => unknown) => fn(db),
  };

  return { db };
});

import * as schema from '@/db/schema';
import { createInvoicingActions, createInvoicingLoaders } from '@/modules/invoicing';

type Action = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<any> };
const adminCtx = { locals: { user: { role: 'admin' } } };
const CLIENT_ID = '11111111-1111-4111-8111-111111111111';

const client = {
  id: CLIENT_ID,
  firstName: 'Camille',
  lastName: 'Martin',
  company: 'Les Rochers',
  email: 'camille@example.test',
  phone: '0600000000',
  address: '12 rue du Phare',
  city: 'Biarritz',
  postalCode: '64200',
  country: 'France',
};
const line = { description: 'Nuitee', quantity: '2', unitPrice: '100', total: '200', taxRate: '10', sortOrder: 0 };

const actions = createInvoicingActions();
const loaders = createInvoicingLoaders();

async function expectActionError(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toMatchObject({ code });
}

describe('invoicing actions', () => {
  beforeEach(() => {
    state.rows.clear();
    state.changes.length = 0;
    state.rows.set(schema.clients, [{ ...client }]);
    state.rows.set(schema.invoices, []);
    state.rows.set(schema.invoiceItems, []);
    state.rows.set(schema.invoiceSequences, []);
    state.rows.set(schema.invoiceSnapshots, []);
    state.rows.set(schema.quotes, []);
    state.rows.set(schema.quoteItems, []);
  });

  it('issues a draft with an allocated number and an immutable snapshot', async () => {
    state.rows.get(schema.invoiceItems)!.push({ id: 'line-1', invoiceId: 'invoice-1', ...line });
    state.rows.get(schema.invoices)!.push({
      id: 'invoice-1', invoiceNumber: 'DRAFT-1', clientId: CLIENT_ID, status: 'draft',
      issueDate: '2026-01-05', dueDate: '2026-02-04', subtotal: '200', taxRate: '10',
      taxAmount: '20', total: '220', notes: 'Sejour',
    });

    const result = await (actions.issueInvoice as Action).handler({ id: 'invoice-1' }, adminCtx);

    expect(result).toMatchObject({ id: 'invoice-1', invoiceNumber: 'F-2026-001', sequence: 1 });
    const snapshot = await loaders.getInvoiceSnapshot('invoice-1');
    expect(snapshot?.number).toBe('F-2026-001');
    expect(snapshot?.customer).toMatchObject({ firstName: 'Camille', lastName: 'Martin', address: '12 rue du Phare' });
    expect(snapshot?.lines).toEqual([{ ...line, quantity: '2', total: '200' }]);
    expect(snapshot?.taxBreakdown).toEqual([{ taxRate: '10', taxableAmount: '200.00', taxAmount: '20.00' }]);
    expect(snapshot?.total).toBe('220.00');
  });

  it('keeps the issued snapshot even after the customer changes', async () => {
    state.rows.get(schema.invoiceItems)!.push({ id: 'line-1', invoiceId: 'invoice-1', ...line });
    state.rows.get(schema.invoices)!.push({
      id: 'invoice-1', invoiceNumber: 'DRAFT-1', clientId: CLIENT_ID, status: 'draft',
      issueDate: '2026-01-05', dueDate: '2026-02-04', subtotal: '200', taxRate: '10',
      taxAmount: '20', total: '220',
    });

    await (actions.issueInvoice as Action).handler({ id: 'invoice-1' }, adminCtx);
    state.rows.get(schema.clients)![0].firstName = 'Modifie';
    state.rows.get(schema.clients)![0].address = 'Ailleurs';

    const snapshot = await loaders.getInvoiceSnapshot('invoice-1');
    expect(snapshot?.customer?.firstName).toBe('Camille');
    expect(snapshot?.customer?.address).toBe('12 rue du Phare');
  });

  it('rejects updating or deleting an issued invoice', async () => {
    const issued = {
      id: 'invoice-1', invoiceNumber: 'F-2026-001', clientId: CLIENT_ID, status: 'sent',
      issueDate: '2026-01-05', dueDate: '2026-02-04', subtotal: '200', taxRate: '10',
      taxAmount: '20', total: '220',
    };
    state.rows.get(schema.invoices)!.push({ ...issued });

    await expectActionError(
      (actions.saveInvoice as Action).handler({ ...issued, items: [] }, adminCtx), 'CONFLICT',
    );
    await expectActionError(
      (actions.deleteInvoice as Action).handler({ id: 'invoice-1' }, adminCtx), 'CONFLICT',
    );
    expect(state.rows.get(schema.invoices)?.[0]).toMatchObject(issued);
  });

  it('rejects updating or deleting a converted quote', async () => {
    state.rows.get(schema.quotes)!.push({
      id: 'quote-1', quoteNumber: 'D-2026-001', clientId: CLIENT_ID, status: 'converted',
      issueDate: '2026-01-01', validUntil: '2026-01-31', subtotal: '200', taxRate: '10',
      taxAmount: '20', total: '220', convertedInvoiceId: 'invoice-1',
    });

    await expectActionError(
      (actions.saveQuote as Action).handler({ id: 'quote-1', quoteNumber: 'D-2026-001', issueDate: '2026-01-01', validUntil: '2026-01-31', items: [] }, adminCtx),
      'CONFLICT',
    );
    await expectActionError(
      (actions.deleteQuote as Action).handler({ id: 'quote-1' }, adminCtx), 'CONFLICT',
    );
  });

  it('converts an editable quote into an issued invoice and locks the source', async () => {
    state.rows.get(schema.quotes)!.push({
      id: 'quote-1', quoteNumber: 'D-2026-001', clientId: CLIENT_ID, status: 'draft',
      issueDate: '2026-01-01', validUntil: '2026-01-31', subtotal: '200', taxRate: '10',
      taxAmount: '20', total: '220', convertedInvoiceId: null,
    });
    state.rows.get(schema.quoteItems)!.push({ id: 'quote-line-1', quoteId: 'quote-1', ...line });

    const result = await (actions.convertQuoteToInvoice as Action).handler(
      { quoteId: 'quote-1' }, adminCtx,
    );

    expect(result.invoiceNumber).toBe('F-2026-001');
    expect(state.rows.get(schema.quotes)?.[0]).toMatchObject({ status: 'converted', convertedInvoiceId: result.invoiceId });
    const snapshot = await loaders.getInvoiceSnapshot(result.invoiceId);
    expect(snapshot?.sourceQuoteId).toBe('quote-1');
    expect(snapshot?.lines[0].taxRate).toBe('10');
  });
});
