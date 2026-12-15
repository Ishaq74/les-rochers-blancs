import { beforeEach, describe, expect, it, vi } from 'vitest';

type QueryRecord = {
  table: unknown;
  values?: unknown;
  condition?: unknown;
};

const state = vi.hoisted(() => ({
  inserts: [] as QueryRecord[],
  deletes: [] as QueryRecord[],
  updates: [] as QueryRecord[],
  changes: [] as string[],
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
  freshness: {
    declareChange: (scope: string) => {
      state.changes.push(scope);
    },
  },
}));

vi.mock('@/db', () => {
  function query(record: QueryRecord) {
    return {
      values(values: unknown) {
        record.values = values;
        return this;
      },
      set(values: unknown) {
        record.values = values;
        return this;
      },
      where(condition: unknown) {
        record.condition = condition;
        return Promise.resolve([]);
      },
      returning() {
        return Promise.resolve([{ id: 'generated-id' }]);
      },
    };
  }

  const tx = {
    insert: (table: unknown) => {
      const record: QueryRecord = { table };
      state.inserts.push(record);
      return query(record);
    },
    delete: (table: unknown) => {
      const record: QueryRecord = { table };
      state.deletes.push(record);
      return query(record);
    },
    update: (table: unknown) => {
      const record: QueryRecord = { table };
      state.updates.push(record);
      return query(record);
    },
  };

  const select = () => ({
    from: () => ({
      where: () => Promise.resolve([{ id: 'generated-id', status: 'draft' }]),
    }),
  });

  return {
    db: {
      ...tx,
      select,
      transaction: async (fn: (transaction: typeof tx & { select: typeof select }) => unknown) => fn({ ...tx, select }),
    },
  };
});

import * as schema from '@/db/schema';
import { guestRecordsActions } from '@/modules/guest-records/actions';
import { invoicingActions } from '@/modules/invoicing/actions';

type Action = {
  handler: (input: Record<string, unknown>, ctx: unknown) => Promise<unknown>;
};

const adminCtx = { locals: { user: { role: 'admin' } } };
const CLIENT_ID = '11111111-1111-4111-8111-111111111111';
const ITEM = { description: 'Nuitée', quantity: '1', unitPrice: '120', total: '120', sortOrder: 0 };

const invoiceInput = {
  invoiceNumber: 'F-2026-001',
  status: 'draft',
  issueDate: '2026-01-01',
  dueDate: '2026-01-31',
  items: [ITEM],
};
const quoteInput = {
  quoteNumber: 'D-2026-001',
  status: 'draft',
  issueDate: '2026-01-01',
  validUntil: '2026-01-31',
  items: [ITEM],
};

const saveInvoice = invoicingActions.saveInvoice as unknown as Action;
const saveQuote = invoicingActions.saveQuote as unknown as Action;
const saveReservation = guestRecordsActions.saveReservation as unknown as Action;

describe('Guest records actions', () => {
  beforeEach(() => {
    state.inserts.length = 0;
    state.deletes.length = 0;
    state.updates.length = 0;
    state.changes.length = 0;
  });

  it('writes invoice lines with the Drizzle TS key, not the physical column name', async () => {
    await saveInvoice.handler(invoiceInput, adminCtx);

    const insert = state.inserts.find((entry) => entry.table === schema.invoiceItems);
    expect(insert).toBeDefined();
    expect(insert?.values).toEqual([{ ...ITEM, invoiceId: 'generated-id' }]);
    expect(Object.keys((insert?.values as Array<Record<string, unknown>>)[0])).not.toContain('invoice_id');
  });

  it('writes quote lines with the Drizzle TS key, not the physical column name', async () => {
    await saveQuote.handler(quoteInput, adminCtx);

    const insert = state.inserts.find((entry) => entry.table === schema.quoteItems);
    expect(insert).toBeDefined();
    expect(insert?.values).toEqual([{ ...ITEM, quoteId: 'generated-id' }]);
    expect(Object.keys((insert?.values as Array<Record<string, unknown>>)[0])).not.toContain('quote_id');
  });

  it('deletes existing invoice lines when the items array is empty', async () => {
    await saveInvoice.handler({ ...invoiceInput, id: CLIENT_ID, items: [] }, adminCtx);

    expect(state.deletes.some((entry) => entry.table === schema.invoiceItems)).toBe(true);
    expect(state.inserts.some((entry) => entry.table === schema.invoiceItems)).toBe(false);
    expect(state.updates.some((entry) => entry.table === schema.invoices)).toBe(true);
  });

  it('deletes existing quote lines when the items array is empty', async () => {
    await saveQuote.handler({ ...quoteInput, id: CLIENT_ID, items: [] }, adminCtx);

    expect(state.deletes.some((entry) => entry.table === schema.quoteItems)).toBe(true);
    expect(state.inserts.some((entry) => entry.table === schema.quoteItems)).toBe(false);
    expect(state.updates.some((entry) => entry.table === schema.quotes)).toBe(true);
  });

  it('persists the client id supplied by the admin reservation form', async () => {
    await saveReservation.handler({
      clientId: CLIENT_ID,
      type: 'room',
      status: 'pending',
      startDate: '2026-04-01T10:00:00Z',
      guestsCount: 2,
    }, adminCtx);

    const insert = state.inserts.find((entry) => entry.table === schema.reservations);
    expect((insert?.values as { clientId: string | null } | undefined)?.clientId).toBe(CLIENT_ID);
  });

  it('stores a blank reservation client as null so the save does not fail', async () => {
    await saveReservation.handler({
      clientId: null,
      type: 'restaurant',
      status: 'pending',
      startDate: '2026-04-01T10:00:00Z',
    }, adminCtx);

    const insert = state.inserts.find((entry) => entry.table === schema.reservations);
    expect((insert?.values as { clientId: string | null } | undefined)?.clientId).toBeNull();
  });

  it('does not register the dead list actions any more', () => {
    expect(Object.keys(guestRecordsActions)).toEqual(expect.not.arrayContaining([
      'listInvoices', 'listQuotes', 'listReservations', 'listContactMessages', 'listClients',
    ]));
    expect(Object.keys(guestRecordsActions)).toEqual(expect.arrayContaining([
      'saveClient', 'deleteClient', 'saveReservation', 'deleteReservation',
    ]));
  });
});
