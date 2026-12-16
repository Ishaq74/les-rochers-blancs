# pnpm db:seed

```text
pnpm db:seed
```

`pnpm db:seed` exécute `scripts/seed.ts`, qui passe par `scripts/seed-manifest.ts` et le manifeste `src/database/data/manifest.ts`. Il insère avec `onConflictDoNothing()` sur les clés naturelles. Le relancer est sans effet sur les lignes existantes, mais il réinsère les lignes supprimées depuis `/admin`.

Voir [Seed et compte admin](../learn.md#seed-et-compte-admin).
