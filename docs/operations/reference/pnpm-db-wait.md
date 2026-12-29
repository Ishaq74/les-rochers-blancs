# pnpm db:wait

```text
pnpm db:wait
# DB_WAIT_MAX_ATTEMPTS=30, DB_WAIT_DELAY_MS=2000
```

`pnpm db:wait` exécute `scripts/db-wait.ts` sans charger automatiquement `.env`. Le processus doit donc déjà recevoir `DATABASE_URL`, par export shell, `env_file` Compose ou configuration de service. Il teste `select 1` jusqu'à ce que la base réponde.

Il utilise `DB_WAIT_MAX_ATTEMPTS` tentatives et `DB_WAIT_DELAY_MS` entre deux essais. Il réussit dès la première réponse et échoue avec un code 1 après la dernière tentative.

Voir [Migration Drizzle](../learn.md#migration-drizzle) et [PostgreSQL et migrations](../../deployment/shared/database-and-migrations.md).