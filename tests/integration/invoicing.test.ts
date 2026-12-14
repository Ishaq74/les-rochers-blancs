import fs from 'node:fs';
import path from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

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

import { createInvoicingActions, createInvoicingLoaders } from '@/modules/invoicing';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required for integration tests');

const adminUrl = new URL(url);
adminUrl.pathname = '/postgres';
adminUrl.search = '';
const dbName = `lrbc_invoicing_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = '';

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let actions: ReturnType<typeof createInvoicingActions>;
let loaders: ReturnType<typeof createInvoicingLoaders>;
let clientId: string;

const adminCtx = { locals: { user: { role: 'admin' } } } as never;
const ITEM = { description: 'Nuitee', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0 };

type Action = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<any> };

async function draft(input: Record<string, unknown> = {}) {
  return (actions.saveInvoice as Action).handler({
    issueDate: '2026-01-05',
    dueDate: '2026-02-04',
    subtotal: '200',
    taxRate: '10',
    taxAmount: '20',
    total: '220',
    items: [ITEM],
    ...input,
  }, adminCtx);
}

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  client = postgres(testUrl.toString(), { max: 5 });
  const root = path.resolve(process.cwd(), 'drizzle');
  for (const file of fs.readdirSync(root).filter((f) => f.endsWith('.sql')).sort()) {
    const content = fs.readFileSync(path.join(root, file), 'utf8');
    for (const statement of content.split(/-->\s*statement-breakpoint/)) {
      if (statement.trim()) await client.unsafe(statement);
    }
  }
  await client`INSERT INTO clients (first_name, last_name, email) VALUES ('Camille', 'Martin', 'camille@example.test')`;
  const [row] = await client`SELECT id FROM clients WHERE email = 'camille@example.test'`;
  clientId = row.id;
  const database = drizzle(client) as never;
  actions = createInvoicingActions(database);
  loaders = createInvoicingLoaders(database);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe('invoicing lifecycle on a real database', () => {
  it('freezes a snapshot at emission and keeps it after the Customer changes', async () => {
    const { id } = await draft({ clientId });
    const issued = await (actions.issueInvoice as Action).handler({ id }, adminCtx);

    expect(issued.invoiceNumber).toBe('F-2026-001');
    const snapshot = await loaders.getInvoiceSnapshot(id);
    expect(snapshot).toMatchObject({
      number: 'F-2026-001',
      customer: { firstName: 'Camille', lastName: 'Martin' },
      lines: [{ description: 'Nuitee', taxRate: '10', total: '200' }],
      taxBreakdown: [{ taxRate: '10', taxableAmount: '200.00', taxAmount: '20.00' }],
      total: '220.00',
    });

    await client`UPDATE clients SET first_name = 'Modifie', address = 'Ailleurs' WHERE id = ${clientId}`;
    const after = await loaders.getInvoiceSnapshot(id);
    expect(after?.customer?.firstName).toBe('Camille');
    expect(after?.customer?.address).toBeNull();
  });

  it('rejects every update or deletion of an issued invoice, including raw SQL', async () => {
    const { id } = await draft();
    const issued = await (actions.issueInvoice as Action).handler({ id }, adminCtx);

    await expect((actions.saveInvoice as Action).handler({ id, items: [] }, adminCtx))
      .rejects.toMatchObject({ code: 'CONFLICT' });
    await expect((actions.deleteInvoice as Action).handler({ id }, adminCtx))
      .rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(client`UPDATE invoices SET total = '999' WHERE id = ${id}`).rejects.toThrow();
    await expect(client`DELETE FROM invoices WHERE id = ${id}`).rejects.toThrow();
    expect((await loaders.getInvoice(id))?.invoiceNumber).toBe(issued.invoiceNumber);
  });

  it('allocates unique, continuous numbers under concurrent emissions', async () => {
    const drafts = await Promise.all(Array.from({ length: 6 }, () => draft({ clientId })));
    const issued = await Promise.all(
      drafts.map((entry) => (actions.issueInvoice as Action).handler({ id: entry.id }, adminCtx)),
    );
    const numbers = issued.map((entry) => entry.invoiceNumber as string).sort();

    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers).toEqual(['F-2026-003', 'F-2026-004', 'F-2026-005', 'F-2026-006', 'F-2026-007', 'F-2026-008']);
    const sequences = issued.map((entry) => entry.sequence as number).sort((a, b) => a - b);
    expect(sequences).toEqual([3, 4, 5, 6, 7, 8]);
  });

  it('never reuses a number even when a deletion is attempted', async () => {
    await expect(client`DELETE FROM invoices WHERE invoice_number = 'F-2026-001'`).rejects.toThrow();
    const { id } = await draft({ clientId });
    const issued = await (actions.issueInvoice as Action).handler({ id }, adminCtx);
    expect(issued.invoiceNumber).toBe('F-2026-009');
  });

  it('keeps a year sequence independent from another year', async () => {
    const { id } = await draft({ clientId, issueDate: '2027-01-04', dueDate: '2027-02-03' });
    const issued = await (actions.issueInvoice as Action).handler({ id }, adminCtx);
    expect(issued.invoiceNumber).toBe('F-2027-001');
  });

  it('leaves a quote editable until conversion, then locks it', async () => {
    const quote = await client`INSERT INTO quotes (quote_number, client_id, issue_date, valid_until, subtotal, tax_amount, total)
      VALUES ('D-2026-001', ${clientId}, '2026-01-01', '2026-01-31', 200, 20, 220) RETURNING id`;
    const quoteId = quote[0].id as string;
    await client`INSERT INTO quote_items (quote_id, description, quantity, unit_price, tax_rate, total)
      VALUES (${quoteId}, 'Nuitee', 2, 100, 10, 200)`;

    await expect((actions.saveQuote as Action).handler({
      id: quoteId, quoteNumber: 'D-2026-001', issueDate: '2026-01-01', validUntil: '2026-02-01', items: [],
    }, adminCtx)).resolves.toBeDefined();

    const converted = await (actions.convertQuoteToInvoice as Action).handler({ quoteId }, adminCtx);
    expect(converted.invoiceNumber).toBe('F-2026-010');
    expect((await loaders.getInvoiceSnapshot(converted.invoiceId))?.sourceQuoteId).toBe(quoteId);

    await expect((actions.saveQuote as Action).handler({
      id: quoteId, quoteNumber: 'D-2026-001', issueDate: '2026-01-01', validUntil: '2026-02-01', items: [],
    }, adminCtx)).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect((actions.deleteQuote as Action).handler({ id: quoteId }, adminCtx))
      .rejects.toMatchObject({ code: 'CONFLICT' });
  });
});
