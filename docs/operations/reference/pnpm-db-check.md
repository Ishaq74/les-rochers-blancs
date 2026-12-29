# pnpm db:check

```text
pnpm db:check
```

`pnpm db:check` exécute `scripts/db-check.ts` avec `tsx --env-file=.env`. Il charge donc un fichier `.env` à la racine. Si les variables sont injectées dans le processus par systemd, Docker ou un hébergeur et qu'aucun fichier n'existe, appelez directement `pnpm exec tsx scripts/db-check.ts`.

Le script vérifie la connexion à [`DATABASE_URL`](DATABASE_URL.md), affiche l'hôte, la base et l'utilisateur courants, puis compte les tables du schéma `public`. Une connexion impossible affiche la cause et termine avec un code 1.

Voir [Santé de l'application](../learn.md#sante-de-lapplication) et [PostgreSQL et migrations](../../deployment/shared/database-and-migrations.md).