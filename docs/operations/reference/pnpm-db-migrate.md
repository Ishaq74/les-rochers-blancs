# pnpm db:migrate

```text
pnpm db:migrate
```

`pnpm db:migrate` lance `drizzle-kit migrate`. Le fichier `drizzle.config.ts` lit directement `process.env.DATABASE_URL` ; il faut donc fournir la variable au processus. Le script package ne charge pas `.env` lui-même.

La commande applique les fichiers `drizzle/*.sql` absents du journal `drizzle.__drizzle_migrations`. Elle doit être exécutée depuis la racine du dépôt, dans un environnement contenant `drizzle/`, `drizzle.config.ts` et les dépendances Drizzle nécessaires.

Voir [Migration Drizzle](../learn.md#migration-drizzle) et [PostgreSQL et migrations](../../deployment/shared/database-and-migrations.md).