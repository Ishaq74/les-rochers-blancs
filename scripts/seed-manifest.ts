// Runner générique : il ne contient aucune donnée. Le manifest décrit l'ordre
// d'insertion et le mapping vers les tables Drizzle ; les données vivent dans
// src/database/data/*.data.ts (IDs déterministes, un fichier par table logique).
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { and, eq, or } from 'drizzle-orm';
import * as schema from '../src/db/schema';
import { seedManifest } from '../src/database/data/manifest';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const client = postgres(connectionString);
const db = drizzle(client, { schema });

const DATA_DIR = path.resolve(process.cwd(), 'src/database/data');
const FILE_PATTERN = /^\d+[a-z]?-[a-z][a-z0-9-]*\.data\.ts$/;
const DEFAULT_NATURAL_KEYS: readonly (readonly string[])[] = [
  ['id'], ['slug'], ['settingKey'], ['sectionKey'],
];

type Row = Record<string, unknown>;
type Inserter = { insert(t: unknown): { values(r: Row[]): { onConflictDoNothing(): Promise<void> } } };
type Deleter = { delete(t: unknown): { where(c: unknown): Promise<void> } & Promise<void> };

function normalizeRow(row: Row): Row {
  const out: Row = {};
  for (const [key, value] of Object.entries(row)) {
    out[key] = Array.isArray(value) ? JSON.stringify(value) : value;
  }
  return out;
}

async function seed() {
  if (seedManifest.length === 0) {
    console.log('[INFO] Manifest vide : aucune donnée à insérer.');
    return;
  }

  await db.transaction(async (tx) => {
    const entries = seedManifest.map((entry) => {
      const table = (schema as Record<string, unknown>)[entry.schemaExport];
      if (!table) throw new Error(`Export "${entry.schemaExport}" introuvable dans src/db/schema.ts (${entry.dataFile}).`);
      if (!FILE_PATTERN.test(entry.dataFile)) {
        throw new Error(`Nom de fichier invalide : "${entry.dataFile}". Attendu : NNN-nom.data.ts ou NNNx-nom.data.ts.`);
      }
      return { ...entry, table };
    });

    const datasets = await Promise.all(entries.map(async (entry) => {
      const dataURL = pathToFileURL(path.join(DATA_DIR, entry.dataFile)).href;
      const dataModule = await import(dataURL) as Record<string, unknown>;
      const dataset = Object.values(dataModule).find((value) => Array.isArray(value)) as Row[] | undefined;
      return (dataset ?? []).map(normalizeRow);
    }));

    // Vidage ciblé en ordre FK inverse : on ne touche que les lignes portant
    // nos IDs déterministes (ou les tables de jonction, dédiées au manifest).
    for (let i = entries.length - 1; i >= 0; i--) {
      const rows = datasets[i];
      if (rows.length === 0) continue;
      const table = entries[i].table as Record<string, unknown>;
      const deleter = (tx as unknown as Deleter).delete(entries[i].table);
      // Clés naturelles : le seed historique crée services et galerie avec des
      // UUID aléatoires. Les remplacer par ces clés évite doublons et conflits
      // d'unicité au retour. Chaque groupe du manifest est un AND de colonnes,
      // les groupes étant combinés en OR (défaut : id / slug / settingKey /
      // sectionKey). `sectionKey` cible uniquement les sections de la galerie.
      const groups = (entries[i].naturalKeys ?? DEFAULT_NATURAL_KEYS)
        .map((group) => group.filter((key) =>
          key in table && rows.some((row) => typeof row[key] === 'string')))
        .filter((group) => group.length > 0);
      // Une clé composite doit être comparée ligne par ligne (tuple), pas
      // comme le produit cartésien de chaque colonne.
      const conditions = groups.map((group) => or(...rows
        .filter((row) => group.every((key) => typeof row[key] === 'string'))
        .map((row) => and(...group.map((key) => eq(table[key] as never, String(row[key])))))));
      if (conditions.length > 0) {
        await deleter.where(or(...conditions));
      } else {
        await deleter;
      }
    }

    for (let i = 0; i < entries.length; i++) {
      const rows = datasets[i];
      if (rows.length === 0) {
        console.warn(`[SKIP] Dataset vide ou introuvable : ${entries[i].dataFile}`);
        continue;
      }
      const inserter = (tx as unknown as Inserter).insert(entries[i].table).values(rows);
      await inserter.onConflictDoNothing();
      console.log(`[OK] ${entries[i].label} → ${entries[i].schemaExport} (${rows.length} lignes)`);
    }
  });

  console.log('\n✅ Seed terminé.');
}

seed()
  .catch((error: unknown) => {
    console.error('❌ Seed annulé (ROLLBACK) :', error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(() => client.end());
