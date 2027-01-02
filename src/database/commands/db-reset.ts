import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import postgres from 'postgres';

export const DB_RESET_SQL = `
  DROP SCHEMA IF EXISTS public CASCADE;
  DROP SCHEMA IF EXISTS drizzle CASCADE;
  CREATE SCHEMA public;
`;

export interface DbResetOptions {
  reset: boolean;
  seed: boolean;
  admin: boolean;
  yes: boolean;
  help: boolean;
}

export interface DatabaseTarget {
  host: string;
  port: string;
  database: string;
}

const USAGE = `
Commandes de préparation PostgreSQL :

  pnpm db:reset         Reset complet, migrations uniquement (sans seed)
  pnpm db:reset:seed    Reset complet, migrations et seed
  pnpm db:reset:full    Reset complet, migrations, seed et compte admin
  pnpm db:setup         Sans reset : baseline, migrations, seed et compte admin

Options directes :
  --no-reset            Ne supprime pas les schémas ni le journal existants
  --seed                Rejoue le manifeste de seed
  --admin               Crée/met à jour le compte admin de l'environnement
  --yes                 Confirme le reset sans invite (automatisation uniquement)
  --help                Affiche cette aide

Le reset demande de saisir le nom de la base cible, sauf avec --yes.
`;

export function parseDbResetOptions(args: readonly string[]): DbResetOptions {
  const options: DbResetOptions = {
    reset: true,
    seed: false,
    admin: false,
    yes: false,
    help: false,
  };

  for (const arg of args) {
    switch (arg) {
      case '--no-reset':
        options.reset = false;
        break;
      case '--seed':
        options.seed = true;
        break;
      case '--admin':
        options.admin = true;
        break;
      case '--yes':
        options.yes = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        throw new Error(`Option inconnue : ${arg}. Utilisez --help pour voir les commandes disponibles.`);
    }
  }

  return options;
}

export function databaseTarget(connectionString: string): DatabaseTarget {
  const url = new URL(connectionString);
  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error('DATABASE_URL doit utiliser le protocole PostgreSQL.');
  }

  const database = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  if (!database || database.includes('/')) {
    throw new Error('DATABASE_URL doit contenir exactement un nom de base PostgreSQL.');
  }

  return {
    host: url.hostname,
    port: url.port || '5432',
    database,
  };
}

function runNode(entrypoint: string, args: readonly string[] = []): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [entrypoint, ...args], {
      cwd: process.cwd(),
      env: process.env,
      stdio: 'inherit',
    });

    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (code === 0) {
        resolvePromise();
        return;
      }
      reject(new Error(
        `La commande ${entrypoint} a échoué${signal ? ` (signal ${signal})` : ` (code ${code ?? 'inconnu'})`}.`,
      ));
    });
  });
}

async function confirmReset(target: DatabaseTarget, yes: boolean): Promise<void> {
  if (yes) return;
  if (!process.stdin.isTTY) {
    throw new Error('Reset destructif sans terminal interactif : ajoutez explicitement --yes pour confirmer.');
  }

  const readline = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await readline.question(
      `\nCette opération va EFFACER toutes les données de "${target.database}".\nSaisissez le nom de la base pour confirmer : `,
    );
    if (answer.trim() !== target.database) {
      throw new Error('Confirmation incorrecte : reset annulé, aucune donnée supprimée.');
    }
  } finally {
    readline.close();
  }
}

async function resetSchemas(connectionString: string): Promise<void> {
  const sql = postgres(connectionString, {
    max: 1,
    prepare: false,
    connect_timeout: 10,
  });

  try {
    await sql.unsafe(DB_RESET_SQL);
  } finally {
    await sql.end({ timeout: 1 }).catch(() => undefined);
  }
}

export async function runDbResetCommand(args: readonly string[]): Promise<void> {
  const options = parseDbResetOptions(args);
  if (options.help) {
    console.log(USAGE);
    return;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL est requis.');
  }
  if (options.admin && !process.env.ADMIN_PASSWORD && !process.env.ADMIN_PASSWORD_FILE) {
    throw new Error('ADMIN_PASSWORD ou ADMIN_PASSWORD_FILE est requis avec --admin ; aucune modification effectuée.');
  }

  const target = databaseTarget(connectionString);
  console.log(`\nCible PostgreSQL : ${target.host}:${target.port}/${target.database}`);
  console.log(options.reset
    ? 'Mode : reset complet du schéma public et du journal Drizzle.'
    : 'Mode : installation/mise à jour sans reset des schémas.');
  console.log(`Seed : ${options.seed ? 'oui' : 'non'} ; compte admin : ${options.admin ? 'oui' : 'non'}.`);

  const tsxCli = resolve(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const drizzleKit = resolve(process.cwd(), 'node_modules', 'drizzle-kit', 'bin.cjs');

  if (options.reset) await confirmReset(target, options.yes);

  console.log('\n[1/6] Attente de PostgreSQL…');
  await runNode(tsxCli, ['scripts/db-wait.ts']);

  if (options.reset) {
    console.log('[2/6] Suppression et recréation des schémas…');
    await resetSchemas(connectionString);
  } else {
    console.log('[2/6] Reset ignoré : les schémas existants sont conservés.');
  }

  console.log('[3/6] Vérification du journal Drizzle…');
  await runNode(tsxCli, ['scripts/db-baseline.ts']);

  console.log('[4/6] Application des migrations…');
  await runNode(drizzleKit, ['migrate']);

  console.log('[5/6] Données de référence et compte admin…');
  if (options.seed) await runNode(tsxCli, ['scripts/seed.ts']);
  if (options.admin) await runNode(tsxCli, ['scripts/create-admin.ts']);
  if (!options.seed && !options.admin) console.log('Aucune donnée insérée.');

  console.log('[6/6] Vérification finale de la base…');
  await runNode(tsxCli, ['scripts/db-check.ts']);
  console.log('\n✅ Préparation de la base terminée.');
}
