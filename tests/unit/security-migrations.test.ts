import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(process.cwd(), 'drizzle');
const migrations = readdirSync(root)
  .filter((file) => file.endsWith('.sql'))
  .sort()
  .map((file) => ({ file, sql: readFileSync(join(root, file), 'utf8') }));
const forward = migrations.filter((migration) => migration.file > '0000_init.sql');

describe('security forward migrations', () => {
  it('leaves the historical init migration untouched', () => {
    expect(migrations.find((migration) => migration.file === '0000_init.sql')?.sql)
      .toContain("CREATE TYPE \"public\".\"invoice_status\" AS ENUM('draft', 'sent', 'paid', 'overdue', 'cancelled')");
  });

  it('recreates invoice_status without the cancelled value', () => {
    const fix = forward.find((migration) => migration.sql.includes('CREATE TYPE "public"."invoice_status"'));
    expect(fix).toBeDefined();
    expect(fix!.sql).toContain("CREATE TYPE \"public\".\"invoice_status\" AS ENUM('draft', 'sent', 'paid', 'overdue')");
    expect(fix!.sql).toContain('DROP TYPE "public"."invoice_status"');
  });

  it('adds the contact message account link with a foreign key', () => {
    const fix = forward.find((migration) =>
      migration.sql.includes('ALTER TABLE "contact_messages" ADD COLUMN "user_id"'),
    );
    expect(fix).toBeDefined();
    expect(fix!.sql).toContain('contact_messages_user_id_user_id_fk');
  });
});
