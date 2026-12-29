# pnpm check:migrations

```text
pnpm check:migrations
```

`pnpm check:migrations` exécute `scripts/check-migrations.ts` avec `tsx --env-file=.env`. Le script package exige donc un fichier `.env` à la racine ; pour un environnement qui injecte directement les variables, utilisez `pnpm exec tsx scripts/check-migrations.ts`.

Le script crée une base jetable, applique chaque fichier `drizzle/*.sql` en suivant les séparateurs `statement-breakpoint`, puis supprime la base. La CI lance cette vérification. Une entrée du journal sans fichier SQL ou un échec d'application fait échouer la commande.

Voir [Migration Drizzle](../learn.md#migration-drizzle) et [Vérification](../../deployment/verification.md).