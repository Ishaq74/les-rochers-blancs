import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required for integration tests");

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
adminUrl.search = "";
const dbName = `lrbc_invoice_status_${process.pid}_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = "";

const admin = postgres(adminUrl.toString(), { max: 1 });
let db: ReturnType<typeof postgres> | undefined;
const invoiceId = "11111111-1111-4111-8111-111111111111";
const draftId = "22222222-2222-4222-8222-222222222222";
const updatedAt = "2041-01-15T10:00:00.000Z";

function statements(file: string): string[] {
  return fs.readFileSync(path.join(process.cwd(), "drizzle", file), "utf8")
    .split(/-->\s*statement-breakpoint/)
    .map((statement) => statement.trim())
    .filter(Boolean);
}

beforeAll(async () => {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  db = postgres(testUrl.toString(), { max: 1 });

  const migrationFiles = fs.readdirSync(path.join(process.cwd(), "drizzle"))
    .filter((file) => /^000[0-7]_.*\.sql$/.test(file))
    .sort();
  for (const file of migrationFiles) {
    for (const statement of statements(file)) await db.unsafe(statement);
  }

  const snapshot = {
    number: "F-2041-001",
    issueDate: "2041-01-15",
    total: "120.00",
    customer: null,
    lines: [],
    taxBreakdown: [],
  };
  await db`
    INSERT INTO invoices (
      id, invoice_number, status, issue_date, due_date,
      subtotal, tax_rate, tax_amount, total, created_at, updated_at
    ) VALUES (
      ${invoiceId}, 'F-2041-001', 'cancelled', '2041-01-15', '2041-02-14',
      '100', '20', '20', '120', ${updatedAt}, ${updatedAt}
    )
  `;
  await db`
    INSERT INTO invoice_snapshots (
      invoice_id, series, year, sequence, number, issued_at, data
    ) VALUES (
      ${invoiceId}, 'F', 2041, 1, 'F-2041-001', ${updatedAt}, ${db.json(snapshot)}
    )
  `;
  await db`
    INSERT INTO invoice_sequences (series, year, last_number, updated_at)
    VALUES ('F', 2041, 1, ${updatedAt})
  `;
  await db`
    INSERT INTO invoices (
      id, invoice_number, status, issue_date, due_date,
      subtotal, tax_rate, tax_amount, total, created_at, updated_at
    ) VALUES (
      ${draftId}, 'F-2042-001', 'draft', '2042-01-16', '2042-02-15',
      '50', '20', '10', '60', ${updatedAt}, ${updatedAt}
    )
  `;

  for (const statement of statements("0008_security_account_contact_scoping.sql")) {
    await db.unsafe(statement);
  }
});

afterAll(async () => {
  await db?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
});

describe("migration 0008 on an existing database", () => {
  it("materialises a legacy cancellation without rewriting the issued invoice", async () => {
    const [invoice] = await db!`
      SELECT invoice_number, status, issue_date, due_date, subtotal,
        tax_rate, tax_amount, total, created_at, updated_at
      FROM invoices WHERE id = ${invoiceId}
    `;
    expect(invoice).toMatchObject({
      invoice_number: "F-2041-001",
      status: "sent",
      subtotal: "100",
      tax_rate: "20",
      tax_amount: "20",
      total: "120",
    });
    expect(new Date(invoice.updated_at).toISOString()).toEqual(updatedAt);

    const notes = await db!`
      SELECT number, series, year, sequence, original_invoice_id,
        original_invoice_number, original_invoice_date, kind, total, data
      FROM credit_notes WHERE original_invoice_id = ${invoiceId}
    `;
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({
      number: "F-2041-002",
      series: "F",
      year: 2041,
      sequence: 2,
      original_invoice_id: invoiceId,
      original_invoice_number: "F-2041-001",
      kind: "cancellation",
      total: "120.00",
    });
    expect(notes[0].data.originalInvoice).toMatchObject({
      id: invoiceId,
      number: "F-2041-001",
      issueDate: "2041-01-15",
      document: {
        number: "F-2041-001",
        issueDate: "2041-01-15",
        total: "120.00",
      },
    });

    const events = await db!`
      SELECT event_type, document_number FROM invoice_events
      WHERE invoice_id = ${invoiceId} AND event_type = 'cancelled'
    `;
    expect(events).toEqual([{ event_type: "cancelled", document_number: "F-2041-002" }]);

    const [sequence] = await db!`
      SELECT last_number FROM invoice_sequences WHERE series = 'F' AND year = 2041
    `;
    expect(sequence.last_number).toBe(2);

    const [snapshot] = await db!`
      SELECT number, data FROM invoice_snapshots WHERE invoice_id = ${invoiceId}
    `;
    expect(snapshot.number).toBe("F-2041-001");
    expect(snapshot.data.total).toBe("120.00");
  });

  it("does not create corrections for unaffected draft invoices", async () => {
    const [draft] = await db!`SELECT status FROM invoices WHERE id = ${draftId}`;
    expect(draft.status).toBe("draft");
    const corrections = await db!`
      SELECT id FROM credit_notes WHERE original_invoice_id = ${draftId}
    `;
    expect(corrections).toHaveLength(0);
  });

  it("keeps the migrated issued invoice immutable", async () => {
    await expect(db!`
      UPDATE invoices SET total = '999' WHERE id = ${invoiceId}
    `).rejects.toThrow("issued invoice is immutable");
    await expect(db!`
      DELETE FROM invoices WHERE id = ${invoiceId}
    `).rejects.toThrow("issued invoice is immutable");
  });
});
