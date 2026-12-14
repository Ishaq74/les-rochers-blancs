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

  it('links a credit note to the original number and date with its own number, leaving the original intact', async () => {
    const { id } = await draft({ clientId, issueDate: '2031-01-05', dueDate: '2031-02-04' });
    const issued = await (actions.issueInvoice as Action).handler({ id }, adminCtx);
    const original = await loaders.getInvoice(id);
    expect(issued.invoiceNumber).toBe('F-2031-001');

    const note = await (actions.issueCreditNote as Action).handler(
      { invoiceId: id, reason: 'Erreur de prix' }, adminCtx,
    );

    expect(note).toMatchObject({ number: 'F-2031-002', sequence: 2, kind: 'credit' });
    expect(await loaders.getInvoice(id)).toEqual(original);
    expect(await loaders.getCreditNote(note.id)).toMatchObject({
      number: 'F-2031-002',
      kind: 'credit',
      originalInvoiceId: id,
      originalInvoiceNumber: 'F-2031-001',
      originalInvoiceDate: '2031-01-05',
    });
    expect(await loaders.getCreditNoteSnapshot(note.id)).toMatchObject({
      number: 'F-2031-002',
      originalInvoice: {
        id,
        number: 'F-2031-001',
        issueDate: '2031-01-05',
        document: { number: 'F-2031-001', total: '220.00' },
      },
    });
    expect(await loaders.getCreditNotesForInvoice(id)).toHaveLength(1);
  });

  it('cancels with its own number, derives the state and blocks every in-place edit', async () => {
    const { id } = await draft({ clientId, issueDate: '2032-01-05', dueDate: '2032-02-04' });
    await (actions.issueInvoice as Action).handler({ id }, adminCtx);
    const original = await loaders.getInvoice(id);

    const cancelled = await (actions.cancelInvoice as Action).handler(
      { invoiceId: id, reason: 'Annulation' }, adminCtx,
    );

    expect(cancelled).toMatchObject({ number: 'F-2032-002', sequence: 2, kind: 'cancellation' });
    expect(await loaders.getInvoice(id)).toEqual(original);
    expect(await loaders.isInvoiceCancelled(id)).toBe(true);
    expect(await loaders.getCreditNote(cancelled.id)).toMatchObject({
      kind: 'cancellation',
      originalInvoiceNumber: 'F-2032-001',
      originalInvoiceDate: '2032-01-05',
    });

    await expect((actions.cancelInvoice as Action).handler({ invoiceId: id }, adminCtx))
      .rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(client`INSERT INTO credit_notes
      (number, series, year, sequence, original_invoice_id, original_invoice_number, original_invoice_date, kind, total, data)
      VALUES ('F-2032-003', 'F', 2032, 3, ${id}, 'F-2032-001', '2032-01-05', 'cancellation', '220', '{}'::jsonb)`)
      .rejects.toThrow();

    // Create each rejection lazily: an eagerly started promise can reject
    // before expect() attaches and surface as an unhandled rejection.
    for (const edit of [
      () => (actions.saveInvoice as Action).handler({ id, items: [] }, adminCtx),
      () => (actions.deleteInvoice as Action).handler({ id }, adminCtx),
      () => (actions.issueInvoice as Action).handler({ id }, adminCtx),
      () => client`UPDATE invoices SET total = '999' WHERE id = ${id}`,
      () => client`DELETE FROM invoices WHERE id = ${id}`,
    ]) {
      await expect(edit()).rejects.toThrow();
    }
    expect(await loaders.getInvoice(id)).toEqual(original);
  });

  it('never reuses a cancelled number and continues the series for invoices and notes', async () => {
    const first = await draft({ clientId, issueDate: '2033-01-05', dueDate: '2033-02-04' });
    await (actions.issueInvoice as Action).handler({ id: first.id }, adminCtx);
    const cancelled = await (actions.cancelInvoice as Action).handler({ invoiceId: first.id }, adminCtx);
    expect(cancelled.number).toBe('F-2033-002');

    const second = await draft({ clientId, issueDate: '2033-01-06', dueDate: '2033-02-05' });
    const reissued = await (actions.issueInvoice as Action).handler({ id: second.id }, adminCtx);
    expect(reissued.invoiceNumber).toBe('F-2033-003');
    const note = await (actions.issueCreditNote as Action).handler({ invoiceId: second.id }, adminCtx);
    expect(note.number).toBe('F-2033-004');

    const numbers = await client`SELECT number FROM credit_notes UNION ALL SELECT invoice_number AS number FROM invoices`;
    const values = numbers.map((row: { number: string }) => row.number);
    expect(new Set(values).size).toBe(values.length);
  });

  it('rejects a credit note for a draft or a missing invoice', async () => {
    const { id } = await draft({ clientId, issueDate: '2034-01-05', dueDate: '2034-02-04' });
    await expect((actions.issueCreditNote as Action).handler({ invoiceId: id }, adminCtx))
      .rejects.toMatchObject({ code: 'CONFLICT' });
    await expect((actions.issueCreditNote as Action).handler({ invoiceId: '00000000-0000-4000-8000-000000000000' }, adminCtx))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('journals emission, avoir, cancellation and sending in chronological order', async () => {
    const { id } = await draft({ clientId, issueDate: '2035-01-05', dueDate: '2035-02-04' });
    const issued = await (actions.issueInvoice as Action).handler({ id }, adminCtx);
    const credit = await (actions.issueCreditNote as Action).handler(
      { invoiceId: id, reason: 'Erreur de prix' }, adminCtx,
    );
    const cancellation = await (actions.cancelInvoice as Action).handler(
      { invoiceId: id, reason: 'Annulation' }, adminCtx,
    );
    await (actions.recordInvoiceSent as Action).handler(
      { invoiceId: id, detail: 'camille@example.test' }, adminCtx,
    );

    const events = await loaders.getInvoiceEvents(id);
    expect(events.map((event) => event.eventType)).toEqual([
      'issued', 'credit_note', 'cancelled', 'sent',
    ]);
    expect(events.map((event) => event.documentNumber)).toEqual([
      issued.invoiceNumber, credit.number, cancellation.number, issued.invoiceNumber,
    ]);
    expect(events.map((event) => event.detail)).toEqual([
      null, 'Erreur de prix', 'Annulation', 'camille@example.test',
    ]);
    const times = events.map((event) => new Date(event.occurredAt).getTime());
    expect(times.every((time) => !Number.isNaN(time))).toBe(true);
    expect(times).toEqual([...times].sort((left, right) => left - right));
  });

  it('keeps the journal append-only and scoped to one invoice on a real database', async () => {
    const first = await draft({ clientId, issueDate: '2036-01-05', dueDate: '2036-02-04' });
    const second = await draft({ clientId, issueDate: '2036-01-06', dueDate: '2036-02-05' });
    await (actions.issueInvoice as Action).handler({ id: first.id }, adminCtx);
    await (actions.issueInvoice as Action).handler({ id: second.id }, adminCtx);
    const before = await loaders.getInvoiceEvents(first.id);

    await expect(client`UPDATE invoice_events SET detail = 'modifie' WHERE invoice_id = ${first.id}`)
      .rejects.toThrow();
    await expect(client`DELETE FROM invoice_events WHERE invoice_id = ${first.id}`)
      .rejects.toThrow();
    await expect(client`DELETE FROM invoices WHERE id = ${first.id}`)
      .rejects.toThrow();

    expect(await loaders.getInvoiceEvents(first.id)).toEqual(before);
    const other = await loaders.getInvoiceEvents(second.id);
    expect(other).toHaveLength(1);
    expect(other[0].invoiceId).toBe(second.id);
    expect(other[0].documentNumber).toBe('F-2036-002');
    expect(await loaders.getInvoiceEvents('00000000-0000-4000-8000-000000000000')).toEqual([]);
  });
});
