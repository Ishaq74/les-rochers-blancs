# pnpm db:baseline

```text
pnpm db:baseline
```

`pnpm db:baseline` exécute `scripts/db-baseline.ts`. Sur une base déjà remplie, il marque comme appliquées toutes les migrations du journal `drizzle/meta/_journal.json`, mais seulement si toutes les tables attendues sont présentes. Sur une base vide, il ne fait rien. Il refuse un schéma partiel ou étranger et n'écrit alors rien dans `drizzle.__drizzle_migrations`.

Voir [Baseline d'un schéma existant](../learn.md#baseline-dun-schema-existant).
