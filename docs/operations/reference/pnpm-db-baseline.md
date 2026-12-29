# pnpm db:baseline

```text
pnpm db:baseline
```

`pnpm db:baseline` exécute `scripts/db-baseline.ts` avec `tsx --env-file=.env`. Il charge donc un fichier `.env` à la racine du dépôt. Si les variables sont fournies par systemd, Render ou un autre environnement sans ce fichier, exécutez directement `pnpm exec tsx scripts/db-baseline.ts` après avoir exporté `DATABASE_URL`.

Sur une base déjà remplie, le script marque comme appliquées toutes les migrations du journal `drizzle/meta/_journal.json`, mais seulement si toutes les tables attendues sont présentes. Sur une base vide, il ne fait rien. Il refuse un schéma partiel ou étranger et n'écrit alors rien dans `drizzle.__drizzle_migrations`.

Voir [Baseline d'un schéma existant](../learn.md#baseline-dun-schema-existant) et [PostgreSQL et migrations](../../deployment/shared/database-and-migrations.md).