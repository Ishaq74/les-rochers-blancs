import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import postgres from 'postgres';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const sql = postgres(connectionString, {
  max: 1,
  prepare: false,
});

const journalPath = resolve(process.cwd(), 'drizzle', 'meta', '_journal.json');

type JournalEntry = {
  idx: number;
  when: number;
  tag: string;
  breakpoints: boolean;
};

type MigrationFile = { tag: string; when: number; query: string; hash: string };

async function migrationFiles(entries: JournalEntry[]): Promise<MigrationFile[]> {
  const files: MigrationFile[] = [];
  for (const entry of entries) {
    const migrationPath = resolve(process.cwd(), 'drizzle', `${entry.tag}.sql`);
    if (!existsSync(migrationPath)) {
      throw new Error(`Journal entry "${entry.tag}" points to a missing SQL file.`);
    }
    const query = await readFile(migrationPath, 'utf-8');
    files.push({
      tag: entry.tag,
      when: entry.when,
      query,
      hash: createHash('sha256').update(query).digest('hex'),
    });
  }
  return files;
}

/** Table names created by the journal's migrations, i.e. the schema we expect. */
function expectedTableNames(files: MigrationFile[]): string[] {
  const createTable = /\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:(?:public)\s*\.\s*)?"([^"]+)"/gi;
  const names = new Set<string>();
  for (const file of files) {
    for (const match of file.query.matchAll(createTable)) {
      names.add(match[1]);
    }
  }
  return [...names].sort();
}

async function main() {
  const journalRaw = await readFile(journalPath, 'utf-8');
  const journal = JSON.parse(journalRaw) as { entries: JournalEntry[] };
  const files = await migrationFiles(journal.entries);

  await sql`create schema if not exists drizzle`;
  await sql.unsafe(`
    create table if not exists drizzle.__drizzle_migrations (
      id serial primary key,
      hash text not null,
      created_at bigint
    )
  `);

  const [existingLog] = await sql<{ count: number; hashes: string[] }[]>`
    select count(*)::int as count, array_agg(hash) as hashes
    from drizzle.__drizzle_migrations
  `;

  if ((existingLog?.count ?? 0) > 0) {
    const applied = new Set(existingLog.hashes ?? []);
    const missing = files.filter((file) => !applied.has(file.hash));
    if (missing.length > 0) {
      console.warn(
        `Journal diverged: ${missing.length}/${files.length} migrations in drizzle.meta are not applied ` +
        `(${missing.map((file) => file.tag).join(', ')}). Run pnpm db:migrate or apply the missing SQL manually.`,
      );
    } else {
      console.log(`Journal already populated and aligned (${files.length} migrations). No baseline needed.`);
    }
    return;
  }

  const actualTables = await sql<{ table_name: string }[]>`
    select table_name
    from information_schema.tables
    where table_schema = 'public'
      and table_type = 'BASE TABLE'
  `;

  if (actualTables.length === 0) {
    console.log('Fresh database detected. Skipping baseline so db:migrate can apply everything normally.');
    return;
  }

  // A non-empty public schema may be a half-migrated or unrelated database.
  // Marking every migration as applied in that case would permanently skip
  // the SQL that creates the missing tables. Refuse unless the full expected
  // table set is present.
  const expected = expectedTableNames(files);
  if (expected.length === 0) {
    throw new Error(
      'Could not derive any expected tables from drizzle.meta; refusing to baseline a non-empty public schema.',
    );
  }
  const present = new Set(actualTables.map((row) => row.table_name));
  const missingTables = expected.filter((name) => !present.has(name));
  if (missingTables.length > 0) {
    throw new Error(
      `Refusing to baseline: the public schema is missing ${missingTables.length}/${expected.length} ` +
      `expected table(s): ${missingTables.join(', ')}. ` +
      'Baselining here would mark all migrations as applied and skip their SQL. ' +
      'Start from an empty database or apply the migrations manually before baselining.',
    );
  }

  await sql.begin(async (tx) => {
    for (const file of files) {
      await tx.unsafe(
        'insert into drizzle.__drizzle_migrations ("hash", "created_at") values ($1, $2)',
        [file.hash, file.when],
      );
    }
  });

  console.log(`Baselined ${files.length} migrations in drizzle.__drizzle_migrations.`);
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 1 }).catch(() => undefined);
}
