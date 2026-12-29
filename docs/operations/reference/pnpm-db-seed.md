# pnpm db:seed

```text
pnpm db:seed
```

`pnpm db:seed` exécute `scripts/seed.ts`, qui passe par `scripts/seed-manifest.ts` et le manifeste `src/database/data/manifest.ts`. Le script package charge explicitement `.env` via `tsx --env-file=.env`. Si les variables sont injectées ailleurs, utilisez `pnpm exec tsx scripts/seed.ts` dans le processus déjà configuré.

Le seed insère avec `onConflictDoNothing()` sur les clés naturelles. Le relancer ne remplace pas les lignes existantes, mais il réinsère les lignes supprimées depuis `/admin`. Ce n'est pas une commande générique de remise à zéro du contenu éditorial.

Voir [Données de référence et seed](../learn.md#donnees-de-reference-et-seed).