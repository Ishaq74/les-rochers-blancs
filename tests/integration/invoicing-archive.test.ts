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
const dbName = `lrbc_archive_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = '';

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres>;
let actions: ReturnType<typeof createInvoicingActions>;
let loaders: ReturnType<typeof createInvoicingLoaders>;

const adminCtx = { locals: { user: { role: 'admin' } } } as never;
type Action = { handler: (input: Record<string, unknown>, ctx: unknown) => Promise<any> };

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
  await client`INSERT INTO clients (first_name, last_name, email) VALUES ('Camille', 'Martin', 'archive@example.test')`;
  const database = drizzle(client) as never;
  actions = createInvoicingActions(database);
  loaders = createInvoicingLoaders(database);
});

afterAll(async () => {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

async function invoice(issueDate: string) {
  const [row] = await client`
    INSERT INTO invoices (client_id, invoice_number, status, issue_date, due_date, subtotal, tax_rate, tax_amount, total)
    VALUES ((SELECT id FROM clients WHERE email = 'archive@example.test'), ${`DRAFT-${issueDate}`}, 'sent', ${issueDate}, ${issueDate}, '200', '10', '20', '220')
    RETURNING id`;
  return row.id as string;
}

describe('ten-year intermediate archive seam', () => {
  it('archives only invoices past the retention deadline, through the real archive table', async () => {
    const oldId = await invoice('2010-01-05');
    const recentId = await invoice('2026-01-05');
    await loaders.ensureInvoiceArchive(oldId);
    await loaders.ensureInvoiceArchive(recentId);

    const [expired] = await client`SELECT retention_until FROM invoice_archive WHERE invoice_id = ${oldId}`;
    expect(String(expired.retention_until)).toBe('2020-12-31');

    const result = await (actions.archiveExpiredInvoices as Action).handler({ now: '2026-01-01' }, adminCtx);
    expect(result).toMatchObject({ count: 1, archived: [oldId] });

    expect(await loaders.getInvoiceArchive(oldId)).toMatchObject({
      archiveState: 'intermediate_archive',
    });
    expect(await loaders.getInvoiceArchive(recentId)).toMatchObject({ archiveState: 'active' });
    // The invoice itself is never deleted or rewritten.
    expect(await loaders.getInvoice(oldId)).toMatchObject({ id: oldId, status: 'sent' });
  });

  it('refuses to archive without an administrator', async () => {
    await expect((actions.archiveExpiredInvoices as Action).handler(
      {}, { locals: { user: null } },
    )).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});
