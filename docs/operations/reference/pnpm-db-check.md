# pnpm db:check

```text
pnpm db:check
```

`pnpm db:check` exécute `scripts/db-check.ts`. Il vérifie la connexion à [`DATABASE_URL`](DATABASE_URL.md), affiche la base et l'utilisateur courants, puis compte les tables du schéma `public`. Une connexion impossible affiche la cause et termine avec un code 1.

Voir [Santé et observation](../learn.md#sante-et-observation).
