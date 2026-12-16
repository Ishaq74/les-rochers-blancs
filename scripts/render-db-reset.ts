/**
 * Recréer une base Render à vide, de façon contrôlée.
 *
 *   npx tsx scripts/render-db-reset.ts --dry-run     # affiche le plan, rien ne change
 *   npx tsx scripts/render-db-reset.ts --confirm     # exécute drop + create
 *
 * La cible est TOUJOURS la base de .env.render (ou DATABASE_URL déjà présent
 * dans l'environnement). Aucun identifiant ni mot de passe n'est affiché :
 * seuls le nom de la base et les étapes sont journalisés.
 */
import postgres from 'postgres';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const confirmed = args.includes('--confirm');

if (!dryRun && !confirmed) {
  console.error('Usage: render-db-reset --dry-run | --confirm');
  console.error('Refusing to touch a database without an explicit flag.');
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile('.env.render');
  } catch {
    console.error('DATABASE_URL is missing; load .env.render or export it first.');
    process.exit(1);
  }
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is missing; refusing to continue.');
  process.exit(1);
}

let target: URL;
try {
  target = new URL(connectionString);
} catch {
  console.error('DATABASE_URL must be an absolute URL; refusing to continue.');
  process.exit(1);
}

const databaseName = decodeURIComponent(target.pathname.replace(/^\//, ''));
if (!/^[A-Za-z0-9_-]+$/.test(databaseName)) {
  console.error(`Refusing to reset an unexpected database name: ${databaseName}`);
  process.exit(1);
}

const admin = new URL(target.toString());
admin.pathname = '/postgres';

const steps = [
  `terminate connections to "${databaseName}"`,
  `drop database "${databaseName}"`,
  `create database "${databaseName}"`,
];

console.log(`Target database: ${databaseName}`);
for (const step of steps) console.log(`  ${dryRun ? '[dry-run] ' : ''}${step}`);
if (!dryRun) console.log('Running with --confirm: this is destructive and irreversible.');

if (dryRun) process.exit(0);

const sql = postgres(admin.toString(), {
  max: 1,
  connect_timeout: 10,
  idle_timeout: 5,
  prepare: false,
});

try {
  await sql`select 1`;
  await sql`select pg_terminate_backend(pid) from pg_stat_activity where datname = ${databaseName} and pid <> pg_backend_pid()`;
  await sql.unsafe(`drop database if exists "${databaseName}"`);
  await sql.unsafe(`create database "${databaseName}"`);
  console.log(`Database "${databaseName}" recreated empty.`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Reset failed: ${message}`);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 1 }).catch(() => undefined);
}
