import fs from 'node:fs';
import path from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// The official Schematron requires the seller's VAT and registration ids.
process.env.INVOICE_ISSUER_VAT_ID ??= 'FR40303265045';
process.env.INVOICE_ISSUER_SIREN ??= '303265045';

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

import { createAccountDocuments } from '@/modules/account/documents';
import { createAccountLoaders } from '@/modules/account/loaders';
import { createInvoiceDelivery } from '@/modules/invoicing/delivery';
import {
  INVOICE_RETENTION_YEARS,
  invoiceRetentionUntil,
} from '@/modules/invoicing/domain';
import { createInvoicingActions, createInvoicingLoaders } from '@/modules/invoicing';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required for integration tests');

const adminUrl = new URL(url);
adminUrl.pathname = '/postgres';
adminUrl.search = '';
const dbName = `lrbc_account_isolation_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = '';

const admin = postgres(adminUrl.toString(), { max: 1 });
let sql: ReturnType<typeof postgres>;
let actions: ReturnType<typeof createInvoicingActions>;
let invoicing: ReturnType<typeof createInvoicingLoaders>;
let accounts: ReturnType<typeof createAccountLoaders>;
let documents: ReturnType<typeof createAccountDocuments>;

const C1 = '11111111-1111-4111-8111-111111111111';
const C2 = '22222222-2222-4222-8222-222222222222';
const C3 = '33333333-3333-4333-8333-333333333333';
const POST_ID = '44444444-4444-4444-8444-444444444444';
const COMMENT_U1 = '55555555-5555-4555-8555-555555555555';
const COMMENT_U2 = '66666666-6666-4666-8666-666666666666';
const COMMENT_LEGACY = '77777777-7777-4777-8777-777777777777';
const adminCtx = { locals: { user: { role: 'admin' } } } as never;
const u1 = { id: 'u1', email: 'camille@example.test', name: 'Camille' };
const u2 = { id: 'u2', email: 'olivier@example.test', name: 'Olivier' };
const legacy = { id: 'u3', email: 'camille@example.test', name: 'Legacy' };
const ITEM = { description: 'Nuitee', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0 };

type Action = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<any> };

const store = new Map<string, Uint8Array>();
const documentStore = {
  async write(key: string, bytes: Uint8Array) { store.set(key, bytes); },
  async read(key: string) { return store.get(key) ?? null; },
};

let firstInvoice: string;
let secondInvoice: string;

async function emitFor(clientId: string, notes: string) {
  const saved = await (actions.saveInvoice as Action).handler({
    clientId,
    issueDate: '2026-01-05',
    dueDate: '2026-02-04',
    subtotal: '200', taxRate: '10', taxAmount: '20', total: '220',
    items: [ITEM], notes,
  }, adminCtx);
  const id = saved.id as string;
  await (actions.issueInvoice as Action).handler({ id }, adminCtx);
  await (actions.emitInvoiceDocument as Action).handler({ invoiceId: id }, adminCtx);
  return id;
}

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  sql = postgres(testUrl.toString(), { max: 5 });
  const root = path.resolve(process.cwd(), 'drizzle');
  for (const file of fs.readdirSync(root).filter((f) => f.endsWith('.sql')).sort()) {
    for (const statement of fs.readFileSync(path.join(root, file), 'utf8')
      .split(/-->\s*statement-breakpoint/).map((s) => s.trim()).filter(Boolean)) {
      await sql.unsafe(statement);
    }
  }

  await sql`INSERT INTO "user" (id, name, email) VALUES ('u1', 'Camille', 'camille@example.test'), ('u2', 'Olivier', 'olivier@example.test')`;
  // C3 predates C1 and shares its email but has no Account link: only C3 may
  // ever be found by the legacy email fallback.
  await sql`INSERT INTO clients (id, user_id, first_name, last_name, email, created_at)
    VALUES (${C3}, NULL, 'Ancien', 'Compte', 'camille@example.test', '2020-01-01T00:00:00Z'),
           (${C1}, 'u1', 'Camille', 'Martin', 'camille@example.test', '2026-01-01T00:00:00Z'),
           (${C2}, 'u2', 'Olivier', 'Dubois', 'olivier@example.test', '2026-01-01T00:00:00Z')`;
  await sql`INSERT INTO quotes (quote_number, client_id, status, issue_date, valid_until, subtotal, tax_rate, tax_amount, total)
    VALUES ('D-2026-001', ${C1}, 'sent', '2026-01-05', '2026-02-04', '100', '10', '10', '110'),
           ('D-2026-002', ${C2}, 'sent', '2026-01-05', '2026-02-04', '100', '10', '10', '110')`;

  // Comments and contact messages deliberately share email addresses: only
  // the explicit Account link (never the self-declared email) may expose them.
  await sql`INSERT INTO blog_posts (id, slug, is_published)
    VALUES (${POST_ID}, 'account-isolation-post', true)`;
  await sql`INSERT INTO comments (id, post_id, author_id, author_name, author_email, content, moderation_state)
    VALUES (${COMMENT_U1}, ${POST_ID}, 'u1', 'Camille', 'camille@example.test', 'own comment', 'approved'),
           (${COMMENT_U2}, ${POST_ID}, 'u2', 'Olivier', 'olivier@example.test', 'other comment', 'approved'),
           (${COMMENT_LEGACY}, ${POST_ID}, NULL, 'Ancien', 'camille@example.test', 'legacy comment', 'approved')`;
  await sql`INSERT INTO contact_messages (name, email, message, user_id)
    VALUES ('Camille', 'camille@example.test', 'own message', 'u1'),
           ('Olivier', 'olivier@example.test', 'other message', 'u2'),
           ('Ancien', 'camille@example.test', 'legacy message', NULL)`;

  const database = drizzle(sql) as never;
  actions = createInvoicingActions(database, { documentStore });
  invoicing = createInvoicingLoaders(database, { documentStore });
  accounts = createAccountLoaders(database, {
    isInvoiceCancelled: (id: string) => invoicing.isInvoiceCancelled(id),
  });
  const delivery = createInvoiceDelivery({ loaders: invoicing });
  documents = createAccountDocuments({
    resolveCustomer: (user) => accounts.resolveCustomer(user),
    getInvoice: (id) => invoicing.getInvoice(id),
    getDownload: (id) => delivery.getDownload(id),
    recordAccess: (entry) => accounts.recordDocumentAccess(entry),
  });

  firstInvoice = await emitFor(C1, 'first customer');
  secondInvoice = await emitFor(C2, 'second customer');
});

afterAll(async () => {
  await sql?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe('account isolation on a real database', () => {
  it('shows only the invoices and quotes of the resolved Customer', async () => {
    const [first, second] = await Promise.all([accounts.overview(u1), accounts.overview(u2)]);

    expect(first.client?.id).toBe(C1);
    expect(first.invoices.map((invoice) => invoice.id)).toEqual([firstInvoice]);
    expect(first.quotes.map((quote) => quote.quoteNumber)).toEqual(['D-2026-001']);
    expect(second.client?.id).toBe(C2);
    expect(second.invoices.map((invoice) => invoice.id)).toEqual([secondInvoice]);
    expect(second.quotes.map((quote) => quote.quoteNumber)).toEqual(['D-2026-002']);
  });

  it('resolves by explicit Account link and never falls back to another Customer email', async () => {
    expect((await accounts.resolveCustomer(u1))?.id).toBe(C1);
    expect((await accounts.resolveCustomer(u2))?.id).toBe(C2);

    const resolved = await accounts.resolveCustomer(legacy);
    expect(resolved?.id).toBe(C3);
    const overview = await accounts.overview(legacy);
    expect(overview.invoices).toEqual([]);
    expect(overview.quotes).toEqual([]);
  });

  it('shows only comments and messages linked to the Account, never by email', async () => {
    const first = await accounts.overview(u1);
    const second = await accounts.overview(u2);
    const legacyOverview = await accounts.overview(legacy);

    expect(first.comments.map((comment) => comment.id)).toEqual([COMMENT_U1]);
    expect(first.messages.map((message) => message.message)).toEqual(['own message']);
    expect(second.comments.map((comment) => comment.id)).toEqual([COMMENT_U2]);
    expect(second.messages.map((message) => message.message)).toEqual(['other message']);
    // Same email as u1, but no author id / userId: invisible by design.
    expect(legacyOverview.comments).toEqual([]);
    expect(legacyOverview.messages).toEqual([]);
  });

  it('downloads only its own emitted invoice and journals every attempt', async () => {
    const granted = await documents.downloadOwnInvoice(u1, firstInvoice);
    expect(new Uint8Array(granted.bytes).subarray(0, 5)).toEqual(new TextEncoder().encode('%PDF-'));

    await expect(documents.downloadOwnInvoice(u1, secondInvoice)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(documents.downloadOwnInvoice(u2, firstInvoice)).rejects.toMatchObject({ code: 'FORBIDDEN' });

    const journal = await accounts.getDocumentAccesses(firstInvoice);
    expect(journal.map((entry) => [entry.accountId, entry.customerId, entry.outcome])).toEqual([
      ['u1', C1, 'granted'],
      ['u2', C2, 'denied'],
    ]);
  });

  it('derives cancellation from the correction journal without filtering issued invoices', async () => {
    await (actions.cancelInvoice as Action).handler({ invoiceId: firstInvoice, reason: 'Erreur de saisie' }, adminCtx);

    expect(await invoicing.isInvoiceCancelled(firstInvoice)).toBe(true);
    expect((await invoicing.getInvoice(firstInvoice))?.status).toBe('sent');
    const overview = await accounts.overview(u1);
    expect(overview.invoices).toHaveLength(1);
    expect(overview.invoices[0]).toMatchObject({ id: firstInvoice, cancelled: true });
  });

  it('archives for ten years in a separate state and never deletes the invoice', async () => {
    const active = await invoicing.ensureInvoiceArchive(secondInvoice);
    expect(active).toMatchObject({
      retentionUntil: invoiceRetentionUntil('2026-01-05'),
      retentionYears: INVOICE_RETENTION_YEARS,
      archiveState: 'active',
    });
    expect(active?.archivedAt).toBeNull();

    const archivedAt = new Date('2030-06-01T10:00:00Z');
    const archived = await invoicing.archiveInvoice(firstInvoice, archivedAt);
    expect(archived).toMatchObject({
      retentionUntil: '2036-12-31',
      retentionYears: 10,
      archiveState: 'intermediate_archive',
    });
    expect(archived?.archivedAt?.toISOString()).toBe(archivedAt.toISOString());

    // The archived invoice and its document survive unchanged and remain
    // available to its own Account.
    expect((await invoicing.getInvoice(firstInvoice))?.invoiceNumber).toBeTruthy();
    expect((await invoicing.getInvoiceDocumentFiles(firstInvoice))?.pdf).toBeTruthy();
    await expect(documents.downloadOwnInvoice(u1, firstInvoice)).resolves.toBeTruthy();
    const remaining = await sql`SELECT count(*)::int AS total FROM invoices WHERE id = ${firstInvoice}`;
    expect(remaining[0].total).toBe(1);
  });
});
