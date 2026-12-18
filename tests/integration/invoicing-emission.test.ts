import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// Official validators (xmllint, Saxon, VeraPDF) run in emission tests.
vi.setConfig({ testTimeout: 30000 });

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

import {
  createFileDocumentStore,
  createInvoiceDelivery,
  createInvoicingActions,
  createInvoicingLoaders,
  type EmissionIssuer,
} from '@/modules/invoicing';
import type { EmailPayload } from '@/smtp';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required for integration tests');

const adminUrl = new URL(url);
adminUrl.pathname = '/postgres';
adminUrl.search = '';
const dbName = `lrbc_emission_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = '';

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let actions: ReturnType<typeof createInvoicingActions>;
let loaders: ReturnType<typeof createInvoicingLoaders>;
let clientId: string;
let storageRoot: string;

const adminCtx = { locals: { user: { role: 'admin' } } } as never;
type Action = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<any> };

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

async function issuedInvoice(): Promise<string> {
  const { id } = await (actions.saveInvoice as Action).handler({
    issueDate: '2026-01-05', dueDate: '2026-02-04',
    subtotal: '200', taxRate: '10', taxAmount: '20', total: '220', clientId,
    items: [{ description: 'Nuitée', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0 }],
  }, adminCtx);
  await (actions.issueInvoice as Action).handler({ id }, adminCtx);
  return id;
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
  await client`INSERT INTO clients (first_name, last_name, email) VALUES ('Camille', 'Martin', 'emission@example.test')`;
  const [row] = await client`SELECT id FROM clients WHERE email = 'emission@example.test'`;
  clientId = row.id;
  storageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lrbc-emission-'));
  const store = createFileDocumentStore(storageRoot);
  const database = drizzle(client) as never;
  actions = createInvoicingActions(database, { documentStore: store, issuer });
  loaders = createInvoicingLoaders(database, { documentStore: store });
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
  if (storageRoot) fs.rmSync(storageRoot, { recursive: true, force: true });
});

describe('Factur-X emission on a real database', () => {
  it('stores one validated PDF/A-3 document from the snapshot and leaves the journal unchanged', async () => {
    const id = await issuedInvoice();
    const emitted = await (actions.emitInvoiceDocument as Action).handler({ invoiceId: id }, adminCtx);

    expect(emitted).toMatchObject({
      invoiceId: id,
      number: 'F-2026-001',
      profileUri: 'urn:cen.eu:en16931:2017',
      formatVersion: '1.10',
    });

    const record = await loaders.getInvoiceDocument(id);
    expect(record).toMatchObject({
      profile: 'urn:cen.eu:en16931:2017',
      pdfSha256: emitted.pdfSha256,
      xmlSha256: emitted.xmlSha256,
      schemaVersion: 1,
    });
    const report = record!.validationReport;
    expect(report.conformanceClaimed).toBe(false);
    expect(report.dimensions.every((d) => d.status === 'validated' || Boolean(d.blocker))).toBe(true);
    expect(report.valid).toBe(report.dimensions.every((d) => d.status === 'validated' && d.valid));
    expect(fs.existsSync(path.join(storageRoot, emitted.pdfStorageKey))).toBe(true);
    expect(fs.existsSync(path.join(storageRoot, emitted.xmlStorageKey))).toBe(true);

    const files = await loaders.getInvoiceDocumentFiles(id);
    expect(Buffer.from(files!.pdf).toString('latin1')).toContain('%PDF-1.7');
    expect(Buffer.from(files!.pdf).toString('latin1')).toContain('/AFRelationship /Alternative');
    expect(Buffer.from(files!.xml).toString('utf8')).toContain('urn:cen.eu:en16931:2017');

    const events = await loaders.getInvoiceEvents(id);
    expect(events.map((event) => event.eventType)).toEqual(['issued']);
    await expect((actions.emitInvoiceDocument as Action).handler({ invoiceId: id }, adminCtx))
      .rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('withholds an invalid snapshot: no row, no files, no extra event', async () => {
    // The snapshot is immutable in the database (a trigger blocks updates), so
    // the incoherent values are frozen as-is at emission time.
    const { id } = await (actions.saveInvoice as Action).handler({
      issueDate: '2026-01-05', dueDate: '2026-02-04',
      subtotal: '999.00', taxRate: '10', taxAmount: '99.90', total: '1098.90', clientId,
      items: [{ description: 'Nuitée', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0 }],
    }, adminCtx);
    await (actions.issueInvoice as Action).handler({ id }, adminCtx);

    await expect((actions.emitInvoiceDocument as Action).handler({ invoiceId: id }, adminCtx))
      .rejects.toMatchObject({ code: 'BAD_REQUEST' });

    expect(await loaders.getInvoiceDocument(id)).toBeNull();
    expect(await loaders.getInvoiceDocumentFiles(id)).toBeNull();
    expect((await loaders.getInvoiceEvents(id)).map((event) => event.eventType)).toEqual(['issued']);
  });

  it('refuses emission for a draft invoice', async () => {
    const { id } = await (actions.saveInvoice as Action).handler({
      issueDate: '2026-01-05', dueDate: '2026-02-04', subtotal: '200', taxRate: '10',
      taxAmount: '20', total: '220', clientId, items: [],
    }, adminCtx);
    await expect((actions.emitInvoiceDocument as Action).handler({ invoiceId: id }, adminCtx))
      .rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('previews, downloads and emails the exact emitted bytes, then journals the send', async () => {
    const id = await issuedInvoice();
    const emitted = await (actions.emitInvoiceDocument as Action).handler({ invoiceId: id }, adminCtx);
    const sent: EmailPayload[] = [];
    const delivery = createInvoiceDelivery({
      loaders,
      issuer,
      sendEmail: async (payload) => { sent.push({ ...payload }); },
      recordSent: (input) => (actions.recordInvoiceSent as Action).handler(input, adminCtx),
    });

    const preview = await delivery.getPrintPreview(id);
    const readable = preview.lines.map((line) => line.text).join('\n');
    const download = await delivery.getDownload(id);

    expect(readable).toContain('Total TTC : 220.00');
    expect(Buffer.from(download!.xml).toString('utf8')).toContain('220.00');
    expect(fs.readFileSync(path.join(storageRoot, emitted.pdfStorageKey)))
      .toEqual(Buffer.from(download!.bytes));
    expect(fs.readFileSync(path.join(storageRoot, emitted.xmlStorageKey)))
      .toEqual(Buffer.from(download!.xml));

    const result = await delivery.sendByEmail(id, 'fr');
    expect(result.to).toBe('emission@example.test');
    expect(sent).toHaveLength(1);
    expect(sent[0].attachments?.[0].content).toEqual(download!.bytes);
    expect(sent[0].attachments?.[1].content).toEqual(download!.xml);
    expect((await loaders.getInvoiceEvents(id)).map((event) => event.eventType)).toEqual(['issued', 'sent']);
  });

  it('journals send_failed when the SMTP layer fails, never a successful send', async () => {
    const id = await issuedInvoice();
    await (actions.emitInvoiceDocument as Action).handler({ invoiceId: id }, adminCtx);
    const sendEmail = vi.fn<[EmailPayload], Promise<void>>(async () => {
      throw new Error('SMTP transport unavailable');
    });
    const recordSent = vi.fn(async (input: { invoiceId: string; detail?: string }) =>
      (actions.recordInvoiceSent as Action).handler(input, adminCtx));
    const recordSendFailed = vi.fn(async (input: { invoiceId: string; detail?: string }) =>
      (actions.recordInvoiceSendFailed as Action).handler(input, adminCtx));
    const delivery = createInvoiceDelivery({ loaders, issuer, sendEmail, recordSent, recordSendFailed });

    await expect(delivery.sendByEmail(id)).rejects.toMatchObject({ code: 'SEND_FAILED' });

    expect(recordSent).not.toHaveBeenCalled();
    expect((await loaders.getInvoiceEvents(id)).map((event) => event.eventType))
      .toEqual(['issued', 'send_failed']);
  });
});
