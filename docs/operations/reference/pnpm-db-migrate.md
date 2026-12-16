# pnpm db:migrate

```text
pnpm db:migrate
```

`pnpm db:migrate` lance `drizzle-kit migrate`. Il applique les fichiers `drizzle/*.sql` absents du journal `drizzle.__drizzle_migrations`. Il s'exécute après [`pnpm db:baseline`](pnpm-db-baseline.md) et avant le démarrage de l'application.

Voir [Migration Drizzle](../learn.md#migration-drizzle).
