---
name: database
description: Add tables, migrations and seed data in this repo's Drizzle/Postgres database. Use when editing src/db/schema.ts or drizzle migrations, adding rows under src/database/data, changing the seed manifest or runner, and when a seed fails on columns, foreign keys or determinism.
---

# Database

One schema source: `src/db/schema.ts`. One ordering source: `src/database/data/manifest.ts`. New data lives in numbered files, never inline in a script.

## Steps

1. **Read the table before writing a row.** Open its definition in `src/db/schema.ts` and note the exact column keys, defaults, enums and foreign keys. Several tables have no `createdAt`/`updatedAt`; junction tables have only FK columns. Done when every key you plan to insert exists on the table.

2. **Put rows in a numbered file.** `src/database/data/NNN-name.data.ts` or `NNNx-name.data.ts`, default-exporting an array. Use deterministic IDs, or deterministic FK pairs for composite-primary-key tables. One logical table per file. Done when the new rows are in a data file and no new data literal is in `scripts/`.

3. **Register the dataset in manifest order.** One entry per file with `dataFile`, `schemaExport` (the export name in `src/db/schema.ts`) and `label`. Parents come before children: users, settings, categories, category translations, posts, post translations, links, comments, reviews, helpful votes, reactions. Done when `tests/unit/database/seed-manifest.test.ts` passes.

4. **Generate the migration; never hand-write SQL.** After a schema change run `pnpm db:generate`, then apply it locally with `pnpm db:migrate`. If the local journal was baselined, that command can stop on already-applied files: apply only the new SQL directly for local verification. Validate on a fresh database with `pnpm check:migrations` (it needs `DATABASE_URL` in the environment). Done when the SQL file, snapshot and journal entry are committed.

5. **Keep the seed re-runnable.** `scripts/seed-manifest.ts` deletes manifest rows in reverse FK order by deterministic id, then inserts in manifest order with `onConflictDoNothing`. Add a table with a data file and a manifest entry, not with new code in the runner. Done when `pnpm seed:blog` succeeds twice in a row and the second run changes nothing else.

6. **Verify reality, not types alone.** Query the table and load a page that reads it through its module loader. Done when the seeded rows appear in the rendered app.

## Reference

- `scripts/seed.ts` is a two-line historical entry point that imports the runner; it owns no data. Rooms, menus, theme and CMS content now live in numbered data files and are registered in the manifest. The runner deletes only rows matched by the manifest's natural keys (or all rows of dedicated child/junction tables), never tables outside the manifest.
- `tests/unit/database/seed-manifest.test.ts` is the guardrail for manifest wiring, file naming, locale coverage and SEO title length. Extend it whenever a dataset is added.
- Reference pattern: `Ishaq74/atlaselle:src/database/data/` and `src/database/commands/db.seed.ts`; see `docs/research/architecture/astro-reference-repositories.md`.
