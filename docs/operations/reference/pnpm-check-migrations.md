# pnpm check:migrations

```text
pnpm check:migrations
```

`pnpm check:migrations` exécute `scripts/check-migrations.ts`. Il crée une base jetable, applique chaque fichier `drizzle/*.sql` en suivant les séparateurs `statement-breakpoint`, puis supprime la base. La CI lance cette vérification. Une entrée du journal sans fichier SQL ou un échec d'application fait échouer la commande.

Voir [Migration Drizzle](../learn.md#migration-drizzle).
