import { beforeEach, describe, expect, it, vi } from 'vitest';

// Official validators (xmllint, Saxon, VeraPDF) run in emission tests.
vi.setConfig({ testTimeout: 30000 });

type Row = Record<string, unknown>;
type Table = unknown;

const state = vi.hoisted(() => ({
  rows: new Map<Table, Row[]>(),
  names: new Map<Table, string>(),
  writes: [] as string[],
  changes: [] as string[],
  sequence: 0,
}));

const nameOf = (table: Table) => state.names.get(table) ?? 'unknown';

/** Minimal evaluator for the `eq`/`and` conditions used by the actions under test. */
function matches(row: Row, condition: any): boolean {
  if (!condition) return true;
  const chunks: any[] = condition.queryChunks ?? [];
  const results: boolean[] = [];
  chunks.forEach((chunk, index) => {
    if (chunk?.queryChunks) {
      results.push(matches(row, chunk));
    } else if (chunk?.name && chunk?.table) {
      const columns = chunk.table[Symbol.for('drizzle:Columns')] ?? {};
      const jsKey = Object.keys(columns).find((key) => (columns as any)[key] === chunk) ?? chunk.name;
      const param = chunks.slice(index + 1).find((next) => next?.constructor?.name === 'Param');
      if (param) results.push(String(row[jsKey]) === String(param.value));
    }
  });
  return results.length > 0 ? results.every(Boolean) : true;
}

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

  const thenable = (value: Row[]): any => ({
    returning: () => Promise.resolve(value),
    where: (condition?: any) => thenable(value.filter((row) => matches(row, condition))),
    orderBy: () => thenable(value),
    limit: () => thenable(value),
    onConflictDoUpdate: () => thenable(value),
    then: (resolve: (rows: Row[]) => unknown, reject?: (error: unknown) => unknown) =>
      Promise.resolve(value).then(resolve, reject),
  });

  const insert = (table: Table) => ({
    values(values: Row | Row[]) {
      state.writes.push(`insert:${nameOf(table)}`);
      const inserted = (Array.isArray(values) ? values : [values]).map((row) => ({
        id: `generated-${++state.sequence}`, ...row,
      }));
      if (nameOf(table) === 'invoice_sequences') {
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
      state.writes.push(`update:${nameOf(table)}`);
      const apply = (condition?: any) => {
        const matched = rowsFor(table).filter((row) => matches(row, condition));
        for (const row of matched) Object.assign(row, values);
        return matched;
      };
      return {
        where: (condition: any) => thenable(apply(condition)),
        then: (resolve: (rows: Row[]) => unknown, reject?: (error: unknown) => unknown) =>
          Promise.resolve(apply()).then(resolve, reject),
      };
    },
  });

  const db = {
    insert,
    update,
    delete: (table: Table) => ({
      where: (condition?: any) => {
        state.writes.push(`delete:${nameOf(table)}`);
        const matched = rowsFor(table).filter((row) => matches(row, condition));
        const kept = rowsFor(table).filter((row) => !matched.includes(row));
        rowsFor(table).length = 0;
        rowsFor(table).push(...kept);
        return thenable([]);
      },
    }),
    select: () => ({
      from: (table: Table) => ({ where: (condition?: any) => thenable(rowsFor(table).filter((row) => matches(row, condition))) }),
    }),
    transaction: async (fn: (tx: typeof db) => unknown) => fn(db),
  };

  return { db };
});

import * as schema from '@/db/schema';
import { createInvoicingActions, createInvoicingLoaders } from '@/modules/invoicing';
import type { EmissionIssuer, InvoiceDocumentStore } from '@/modules/invoicing/emission';
import type { EmailPayload } from '@/smtp';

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

const storedFiles = new Map<string, Uint8Array>();
const documentStore: InvoiceDocumentStore = {
  write: async (key, bytes) => { storedFiles.set(key, new Uint8Array(bytes)); },
  read: async (key) => storedFiles.get(key) ?? null,
};
const issuer: EmissionIssuer = {
  name: 'Les Rochers Blancs',
  addressLine: 'Semnoz',
  city: 'Annecy',
  postalCode: '74000',
  countryCode: 'FR',
  vatId: 'FR40303265045',
  registrationId: '303265045',
  email: null,
};
const emissionActions = createInvoicingActions(undefined, { documentStore, issuer });
const emissionLoaders = createInvoicingLoaders(undefined, { documentStore });

const sentPayloads: EmailPayload[] = [];
let sendError: Error | null = null;
const emailActions = createInvoicingActions(undefined, {
  documentStore,
  issuer,
  sendEmail: async (payload) => {
    sentPayloads.push({ ...payload });
    if (sendError) throw sendError;
  },
});

async function expectActionError(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toMatchObject({ code });
}

/** An issued invoice plus its frozen document, the starting point of a correction. */
async function issuedInvoice() {
  state.rows.get(schema.invoiceItems)!.push({ id: 'line-1', invoiceId: 'invoice-1', ...line });
  state.rows.get(schema.invoices)!.push({
    id: 'invoice-1', invoiceNumber: 'DRAFT-1', clientId: CLIENT_ID, status: 'draft',
    issueDate: '2026-01-05', dueDate: '2026-02-04', subtotal: '200', taxRate: '10',
    taxAmount: '20', total: '220',
  });
  await (actions.issueInvoice as Action).handler({ id: 'invoice-1' }, adminCtx);
  state.writes.length = 0;
  return (await loaders.getInvoice('invoice-1'))!;
}

function resetState() {
  state.rows.clear();
  state.names.clear();
  state.writes.length = 0;
  state.changes.length = 0;
  storedFiles.clear();
  for (const [name, table] of [
    ['clients', schema.clients], ['invoices', schema.invoices], ['invoice_items', schema.invoiceItems],
    ['invoice_sequences', schema.invoiceSequences], ['invoice_snapshots', schema.invoiceSnapshots],
    ['invoice_events', schema.invoiceEvents],
    ['invoice_documents', (schema as any).invoiceDocuments],
    ['credit_notes', (schema as any).creditNotes], ['quotes', schema.quotes], ['quote_items', schema.quoteItems],
  ] as Array<[string, Table]>) {
    state.names.set(table, name);
    state.rows.set(table, []);
  }
  state.rows.set(schema.clients, [{ ...client }]);
}

describe('invoicing actions', () => {
  beforeEach(resetState);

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

  it('issues a credit note linked to the original number and date with its own number, leaving the original intact', async () => {
    await issuedInvoice();

    const result = await (actions.issueCreditNote as Action).handler(
      { invoiceId: 'invoice-1', reason: 'Erreur de prix' }, adminCtx,
    );

    expect(result).toMatchObject({ number: 'F-2026-002', sequence: 2 });
    expect(state.writes).not.toContain('update:invoices');
    expect(state.writes).not.toContain('delete:invoices');
    expect(await loaders.getInvoice('invoice-1')).toMatchObject({
      id: 'invoice-1', invoiceNumber: 'F-2026-001', status: 'sent', total: '220',
    });

    const note = await loaders.getCreditNote(result.id);
    expect(note).toMatchObject({
      number: 'F-2026-002',
      kind: 'credit',
      originalInvoiceNumber: 'F-2026-001',
      originalInvoiceDate: '2026-01-05',
    });
    const snapshot = await loaders.getCreditNoteSnapshot(result.id);
    expect(snapshot).toMatchObject({
      number: 'F-2026-002',
      originalInvoice: { number: 'F-2026-001', issueDate: '2026-01-05' },
    });
    expect(snapshot?.originalInvoice.document?.total).toBe('220.00');
    expect(await loaders.getCreditNotesForInvoice('invoice-1')).toHaveLength(1);
  });

  it('cancels with its own number, keeps the original and derives the cancelled state', async () => {
    await issuedInvoice();

    const result = await (actions.cancelInvoice as Action).handler(
      { invoiceId: 'invoice-1', reason: 'Annulation' }, adminCtx,
    );

    expect(result).toMatchObject({ number: 'F-2026-002', sequence: 2 });
    expect(await loaders.getInvoice('invoice-1')).toMatchObject({
      id: 'invoice-1', invoiceNumber: 'F-2026-001', status: 'sent', total: '220',
    });
    expect(state.writes).not.toContain('update:invoices');
    expect(await loaders.getCreditNote(result.id)).toMatchObject({
      kind: 'cancellation',
      originalInvoiceNumber: 'F-2026-001',
      originalInvoiceDate: '2026-01-05',
    });
    expect(await loaders.isInvoiceCancelled('invoice-1')).toBe(true);
  });

  it('rejects a second cancellation and every in-place edit of the original', async () => {
    const original = await issuedInvoice();
    await (actions.cancelInvoice as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);

    await expectActionError(
      (actions.cancelInvoice as Action).handler({ invoiceId: 'invoice-1' }, adminCtx), 'CONFLICT',
    );
    await expectActionError(
      (actions.saveInvoice as Action).handler({ ...original, items: [] }, adminCtx), 'CONFLICT',
    );
    await expectActionError(
      (actions.deleteInvoice as Action).handler({ id: 'invoice-1' }, adminCtx), 'CONFLICT',
    );
    await expectActionError(
      (actions.issueInvoice as Action).handler({ id: 'invoice-1' }, adminCtx), 'CONFLICT',
    );
    expect(await loaders.getInvoice('invoice-1')).toMatchObject({
      id: 'invoice-1', invoiceNumber: 'F-2026-001', status: 'sent', total: '220',
    });
  });

  it('never reuses a number: corrections continue the series after the original', async () => {
    await issuedInvoice();

    const note = await (actions.issueCreditNote as Action).handler(
      { invoiceId: 'invoice-1' }, adminCtx,
    );
    const cancel = await (actions.cancelInvoice as Action).handler(
      { invoiceId: 'invoice-1' }, adminCtx,
    );

    expect(new Set(['F-2026-001', note.number, cancel.number]).size).toBe(3);
    expect(note.sequence).toBe(2);
    expect(cancel.sequence).toBe(3);
  });

  it('rejects a correction of a draft and of a missing invoice', async () => {
    state.rows.get(schema.invoices)!.push({
      id: 'invoice-1', invoiceNumber: 'DRAFT-1', clientId: CLIENT_ID, status: 'draft',
      issueDate: '2026-01-05', dueDate: '2026-02-04', total: '220',
    });

    await expectActionError(
      (actions.issueCreditNote as Action).handler({ invoiceId: 'invoice-1' }, adminCtx), 'CONFLICT',
    );
    await expectActionError(
      (actions.issueCreditNote as Action).handler({ invoiceId: 'missing' }, adminCtx), 'NOT_FOUND',
    );
  });

  it('records a timestamped emission when an invoice is issued, readable by invoice', async () => {
    await issuedInvoice();

    const events = await loaders.getInvoiceEvents('invoice-1');

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      invoiceId: 'invoice-1', eventType: 'issued', documentNumber: 'F-2026-001',
    });
    expect(Date.parse(String(events[0].occurredAt))).not.toBeNaN();
  });

  it('records a credit-note event on the original invoice when an avoir is issued', async () => {
    await issuedInvoice();

    const note = await (actions.issueCreditNote as Action).handler(
      { invoiceId: 'invoice-1', reason: 'Erreur de prix' }, adminCtx,
    );

    expect(await loaders.getInvoiceEvents('invoice-1')).toMatchObject([
      { eventType: 'issued', documentNumber: 'F-2026-001' },
      { eventType: 'credit_note', documentNumber: note.number, detail: 'Erreur de prix' },
    ]);
  });

  it('records a cancellation event on the original invoice when it is cancelled', async () => {
    await issuedInvoice();

    const cancellation = await (actions.cancelInvoice as Action).handler(
      { invoiceId: 'invoice-1', reason: 'Annulation' }, adminCtx,
    );

    expect(await loaders.getInvoiceEvents('invoice-1')).toMatchObject([
      { eventType: 'issued', documentNumber: 'F-2026-001' },
      { eventType: 'cancelled', documentNumber: cancellation.number, detail: 'Annulation' },
    ]);
  });

  it('records a sent event through the journal action the email domain can call', async () => {
    await issuedInvoice();

    const recorded = await (actions.recordInvoiceSent as Action).handler(
      { invoiceId: 'invoice-1', detail: 'camille@example.test' }, adminCtx,
    );

    expect(recorded).toMatchObject({ eventType: 'sent', documentNumber: 'F-2026-001' });
    expect(await loaders.getInvoiceEvents('invoice-1')).toMatchObject([
      { eventType: 'issued', documentNumber: 'F-2026-001' },
      { eventType: 'sent', detail: 'camille@example.test' },
    ]);
  });

  it('refuses to record a send for a draft or an unknown invoice', async () => {
    state.rows.get(schema.invoices)!.push({
      id: 'invoice-1', invoiceNumber: 'DRAFT-1', clientId: CLIENT_ID, status: 'draft',
      issueDate: '2026-01-05', dueDate: '2026-02-04', total: '220',
    });

    await expectActionError(
      (actions.recordInvoiceSent as Action).handler({ invoiceId: 'invoice-1' }, adminCtx), 'CONFLICT',
    );
    await expectActionError(
      (actions.recordInvoiceSent as Action).handler({ invoiceId: 'missing' }, adminCtx), 'NOT_FOUND',
    );
    expect(await loaders.getInvoiceEvents('invoice-1')).toEqual([]);
  });

  it('records an emission when a quote is converted into an invoice', async () => {
    state.rows.get(schema.quotes)!.push({
      id: 'quote-1', quoteNumber: 'D-2026-001', clientId: CLIENT_ID, status: 'draft',
      issueDate: '2026-01-01', validUntil: '2026-01-31', subtotal: '200', taxRate: '10',
      taxAmount: '20', total: '220', convertedInvoiceId: null,
    });
    state.rows.get(schema.quoteItems)!.push({ id: 'quote-line-1', quoteId: 'quote-1', ...line });

    const converted = await (actions.convertQuoteToInvoice as Action).handler({ quoteId: 'quote-1' }, adminCtx);

    expect(await loaders.getInvoiceEvents(converted.invoiceId)).toMatchObject([
      { eventType: 'issued', documentNumber: converted.invoiceNumber },
    ]);
  });

  it('keeps a whole lifecycle in chronological order, oldest event first', async () => {
    await issuedInvoice();
    const credit = await (actions.issueCreditNote as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);
    const cancellation = await (actions.cancelInvoice as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);
    await (actions.recordInvoiceSent as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);

    const events = await loaders.getInvoiceEvents('invoice-1');
    expect(events.map((event) => event.eventType)).toEqual([
      'issued', 'credit_note', 'cancelled', 'sent',
    ]);
    expect(events.map((event) => event.documentNumber)).toEqual([
      'F-2026-001', credit.number, cancellation.number, 'F-2026-001',
    ]);
    const times = events.map((event) => Date.parse(String(event.occurredAt)));
    expect(times.every((value) => !Number.isNaN(value))).toBe(true);
    expect(times).toEqual([...times].sort((left, right) => left - right));
  });

  it('reads only the events of the requested invoice', async () => {
    await issuedInvoice();
    state.rows.get(schema.invoices)!.push({
      id: 'invoice-2', invoiceNumber: 'DRAFT-2', clientId: CLIENT_ID, status: 'draft',
      issueDate: '2026-01-06', dueDate: '2026-02-05', subtotal: '200', taxRate: '10',
      taxAmount: '20', total: '220',
    });
    state.rows.get(schema.invoiceItems)!.push({ id: 'line-2', invoiceId: 'invoice-2', ...line });
    await (actions.issueInvoice as Action).handler({ id: 'invoice-2' }, adminCtx);

    const first = await loaders.getInvoiceEvents('invoice-1');
    const second = await loaders.getInvoiceEvents('invoice-2');
    expect(first).toHaveLength(1);
    expect(second).toHaveLength(1);
    expect(first[0]).toMatchObject({ invoiceId: 'invoice-1', documentNumber: 'F-2026-001' });
    expect(second[0]).toMatchObject({ invoiceId: 'invoice-2', documentNumber: 'F-2026-002' });
    expect(await loaders.getInvoiceEvents('unknown')).toEqual([]);
  });

  it('never updates or deletes a journal event from application code', async () => {
    await issuedInvoice();
    const before = await loaders.getInvoiceEvents('invoice-1');

    await (actions.issueCreditNote as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);
    await (actions.cancelInvoice as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);
    await (actions.recordInvoiceSent as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);

    expect(state.writes).not.toContain('update:invoice_events');
    expect(state.writes).not.toContain('delete:invoice_events');
    expect(state.rows.get(schema.invoiceEvents)).toHaveLength(4);
    expect((await loaders.getInvoiceEvents('invoice-1'))[0]).toEqual(before[0]);
    expect(actions).not.toHaveProperty('updateInvoiceEvent');
    expect(actions).not.toHaveProperty('deleteInvoiceEvent');
  });

  it('emits and stores a Factur-X document with an honest validation report, without changing the issued journal', async () => {
    await issuedInvoice();

    const emitted = await (emissionActions.emitInvoiceDocument as Action).handler(
      { invoiceId: 'invoice-1' }, adminCtx,
    );

    expect(emitted).toMatchObject({
      invoiceId: 'invoice-1',
      number: 'F-2026-001',
      profileUri: 'urn:cen.eu:en16931:2017',
      formatVersion: '1.10',
    });
    expect(storedFiles.size).toBe(2);
    const record = await emissionLoaders.getInvoiceDocument('invoice-1');
    expect(record).toMatchObject({
      invoiceId: 'invoice-1',
      pdfSha256: emitted.pdfSha256,
      xmlSha256: emitted.xmlSha256,
      schemaVersion: 1,
    });
    const report = record!.validationReport;
    expect(report.conformanceClaimed).toBe(false);
    expect(report.dimensions.every((d) => d.status === 'validated' || Boolean(d.blocker))).toBe(true);
    expect(report.valid).toBe(report.dimensions.every((d) => d.status === 'validated' && d.valid));

    const files = await emissionLoaders.getInvoiceDocumentFiles('invoice-1');
    expect(Buffer.from(files!.pdf).toString('latin1')).toContain('%PDF-1.7');
    expect(Buffer.from(files!.xml).toString('utf8')).toContain('urn:cen.eu:en16931:2017');

    expect(await loaders.getInvoiceEvents('invoice-1')).toMatchObject([
      { eventType: 'issued', documentNumber: 'F-2026-001' },
    ]);
    expect(state.writes).not.toContain('insert:invoice_events');
    expect(state.writes).not.toContain('update:invoices');
  });

  it('refuses to emit for a draft, a missing invoice, or a second time', async () => {
    state.rows.get(schema.invoices)!.push({
      id: 'draft-1', invoiceNumber: 'DRAFT-1', clientId: CLIENT_ID, status: 'draft',
      issueDate: '2026-01-05', dueDate: '2026-02-04', total: '220',
    });
    await expectActionError(
      (emissionActions.emitInvoiceDocument as Action).handler({ invoiceId: 'draft-1' }, adminCtx), 'CONFLICT',
    );
    await expectActionError(
      (emissionActions.emitInvoiceDocument as Action).handler({ invoiceId: 'missing' }, adminCtx), 'NOT_FOUND',
    );
    expect(storedFiles.size).toBe(0);

    await issuedInvoice();
    await (emissionActions.emitInvoiceDocument as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);
    await expectActionError(
      (emissionActions.emitInvoiceDocument as Action).handler({ invoiceId: 'invoice-1' }, adminCtx), 'CONFLICT',
    );
    expect(storedFiles.size).toBe(2);
  });

  it('emits locally without any network transmission to a plateforme agréée', async () => {
    await issuedInvoice();
    const fetchSpy = vi.fn(() => { throw new Error('network is not allowed during emission'); });
    vi.stubGlobal('fetch', fetchSpy);
    try {
      await (emissionActions.emitInvoiceDocument as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('withholds emission of an invalid snapshot and stores nothing', async () => {
    await issuedInvoice();
    const snapshotRow = state.rows.get(schema.invoiceSnapshots)![0];
    snapshotRow.data = { ...(snapshotRow.data as Record<string, unknown>), total: '999.00' };
    const filesBefore = storedFiles.size;

    await expectActionError(
      (emissionActions.emitInvoiceDocument as Action).handler({ invoiceId: 'invoice-1' }, adminCtx), 'BAD_REQUEST',
    );

    expect(storedFiles.size).toBe(filesBefore);
    expect(state.rows.get((schema as any).invoiceDocuments)).toHaveLength(0);
    expect(await loaders.getInvoiceEvents('invoice-1')).toHaveLength(1);
  });
});

describe('invoice email delivery through the admin action', () => {
  beforeEach(() => {
    resetState();
    sentPayloads.length = 0;
    sendError = null;
  });

  async function emittedInvoice() {
    await issuedInvoice();
    await (emailActions.emitInvoiceDocument as Action).handler({ invoiceId: 'invoice-1' }, adminCtx);
  }

  it('requires an administrator', async () => {
    await expectActionError(
      (emailActions.sendInvoiceByEmail as Action).handler({ invoiceId: 'invoice-1' }, { locals: { user: null } }),
      'UNAUTHORIZED',
    );
  });

  it('emails the customer with the emitted bytes and journals exactly one sent event', async () => {
    await emittedInvoice();

    const result = await (emailActions.sendInvoiceByEmail as Action).handler(
      { invoiceId: 'invoice-1', locale: 'fr' }, adminCtx,
    );

    expect(result).toMatchObject({
      invoiceId: 'invoice-1',
      to: 'camille@example.test',
      sent: true,
    });
    expect(sentPayloads).toHaveLength(1);
    expect(sentPayloads[0].to).toBe('camille@example.test');
    expect(sentPayloads[0].subject).toBe('Votre facture F-2026-001');
    expect(sentPayloads[0].attachments?.map((attachment) => attachment.filename)).toEqual([
      'F-2026-001.pdf', 'factur-x.xml',
    ]);
    expect(sentPayloads[0].attachments?.[0].content).toEqual(storedFiles.get(
      (await emissionLoaders.getInvoiceDocument('invoice-1'))!.pdfStorageKey,
    ));
    expect(sentPayloads[0].attachments?.[1].content).toEqual(storedFiles.get(
      (await emissionLoaders.getInvoiceDocument('invoice-1'))!.xmlStorageKey,
    ));
    expect(await loaders.getInvoiceEvents('invoice-1')).toMatchObject([
      { eventType: 'issued', documentNumber: 'F-2026-001' },
      { eventType: 'sent', documentNumber: 'F-2026-001', detail: 'camille@example.test' },
    ]);
  });

  it('uses the requested locale for the email copy', async () => {
    await emittedInvoice();

    await (emailActions.sendInvoiceByEmail as Action).handler(
      { invoiceId: 'invoice-1', locale: 'en' }, adminCtx,
    );

    expect(sentPayloads[0].subject).toBe('Your invoice F-2026-001');
  });

  it('journals a failed send as send_failed, never as a successful send', async () => {
    await emittedInvoice();
    sendError = new Error('SMTP unavailable');

    await expectActionError(
      (emailActions.sendInvoiceByEmail as Action).handler({ invoiceId: 'invoice-1' }, adminCtx),
      'INTERNAL_SERVER_ERROR',
    );

    expect(await loaders.getInvoiceEvents('invoice-1')).toMatchObject([
      { eventType: 'issued', documentNumber: 'F-2026-001' },
      { eventType: 'send_failed', documentNumber: 'F-2026-001', detail: 'camille@example.test' },
    ]);
  });

  it('refuses to send an invoice that has no emitted document', async () => {
    await issuedInvoice();

    await expectActionError(
      (emailActions.sendInvoiceByEmail as Action).handler({ invoiceId: 'invoice-1' }, adminCtx),
      'CONFLICT',
    );
    expect(sentPayloads).toHaveLength(0);
    expect(await loaders.getInvoiceEvents('invoice-1')).toHaveLength(1);
  });
});
