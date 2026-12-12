import fs from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is required for check:migrations');
  process.exit(1);
}

const adminUrl = new URL(databaseUrl);
adminUrl.pathname = '/postgres';
adminUrl.search = '';
const dbName = `lrbc_migrations_${Date.now()}`;
const testUrl = new URL(databaseUrl);
testUrl.pathname = `/${dbName}`;
testUrl.search = '';

const admin = postgres(adminUrl.toString(), { max: 1 });
let client: ReturnType<typeof postgres> | undefined;

try {
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  client = postgres(testUrl.toString(), { max: 1 });
  const root = path.join(process.cwd(), 'drizzle');
  const files = fs.readdirSync(root).filter((file) => file.endsWith('.sql')).sort();
  const journal = JSON.parse(fs.readFileSync(path.join(root, 'meta', '_journal.json'), 'utf8')) as {
    entries: Array<{ tag: string }>;
  };
  const missingTags = journal.entries
    .filter((entry) => !fs.existsSync(path.join(root, `${entry.tag}.sql`)))
    .map((entry) => entry.tag);
  if (missingTags.length > 0) {
    console.error(`Journal entries without a SQL file: ${missingTags.join(', ')}`);
    process.exitCode = 1;
  }
  console.log(`migrations: ${files.length} SQL files, ${journal.entries.length} journal entries`);

  for (const file of files) {
    const content = fs.readFileSync(path.join(root, file), 'utf8');
    const statements = content.split(/-->\s*statement-breakpoint/).map((s) => s.trim()).filter(Boolean);
    for (const [index, statement] of statements.entries()) {
      try {
        await client.unsafe(statement);
      } catch (error) {
        console.error(`${file}, statement ${index + 1} failed:`);
        console.error(statement);
        console.error(error);
        process.exitCode = 1;
        throw error;
      }
    }
  }

  console.log(`migrations: ${files.length} files applied successfully on a fresh database`);
} catch (error) {
  if (!process.exitCode) {
    console.error(error);
    process.exitCode = 1;
  }
} finally {
  await client?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
}
