# pnpm db:wait

```text
pnpm db:wait
# DB_WAIT_MAX_ATTEMPTS=30, DB_WAIT_DELAY_MS=2000
```

`pnpm db:wait` exécute `scripts/db-wait.ts`. Il teste `select 1` sur [`DATABASE_URL`](DATABASE_URL.md) jusqu'à ce que la base réponde. Il utilise [`DB_WAIT_MAX_ATTEMPTS`](DB_WAIT_MAX_ATTEMPTS.md) tentatives et [`DB_WAIT_DELAY_MS`](DB_WAIT_DELAY_MS.md) entre deux essais. Il réussit dès la première réponse et échoue avec un code 1 après la dernière tentative.

Voir [Migration Drizzle](../learn.md#migration-drizzle).
