import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const drizzleDirectory = join(process.cwd(), 'drizzle');
const migrations = readdirSync(drizzleDirectory)
  .filter((file) => file.endsWith('.sql'))
  .sort()
  .map((file) => ({
    file,
    sql: readFileSync(join(drizzleDirectory, file), 'utf8'),
  }));

function statements(sql: string): string[] {
  return sql
    .split('--> statement-breakpoint')
    .map((statement) => statement.replace(/--[^\r\n]*/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function rewritesCancelledInvoice(statement: string): boolean {
  return (
    /^UPDATE\s+(?:"public"\.)?"?invoices\b"?\s+SET\s/i.test(statement) &&
    /\bSET\s+"?status\b"?\s*=\s*'[^']+'/i.test(statement) &&
    /'(?:cancelled|canceled)'/i.test(statement)
  );
}

function deletesIssuedInvoices(statement: string): boolean {
  if (!/^DELETE\s+FROM\s+(?:"public"\.)?"?invoices\b"?/i.test(statement)) {
    return false;
  }

  const isDraftOnly =
    /\bWHERE\s+"?status\b"?\s*=\s*'draft'(?=\s|;|$)/i.test(statement) &&
    !/\bOR\b/i.test(statement);
  return !isDraftOnly;
}

describe('invoice immutability migrations', () => {
  it('never rewrites cancelled invoices or deletes issued invoices', () => {
    const violations = migrations.flatMap(({ file, sql }) =>
      statements(sql)
        .filter((statement) => rewritesCancelledInvoice(statement) || deletesIssuedInvoices(statement))
        .map((statement) => `${file}: ${statement}`),
    );

    expect(violations).toEqual([]);
  });

  it('defines the issued-invoice immutability trigger function in 0001', () => {
    const migration = migrations.find(({ file }) => file === '0001_invoicing_immutable_snapshot.sql');

    expect(migration).toBeDefined();
    expect(migration!.sql).toContain('CREATE OR REPLACE FUNCTION "assert_invoice_mutable"()');
  });
});
