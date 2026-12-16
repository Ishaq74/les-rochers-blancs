# Appliquer une migration

Ce guide applique une migration Drizzle commitée sur la base managée. Les migrations s'exécutent avant le démarrage de l'application.

## Ce que ça suppose

[Migration Drizzle](../learn.md#migration-drizzle), [Baseline d'un schéma existant](../learn.md#baseline-dun-schema-existant) et [TLS de la base](../learn.md#tls-de-la-base).

## Étapes

1. Commettez la migration dans une branche et une PR. Ne modifiez jamais une table de production à la main. [Contenu légal dans le CMS](../learn.md#contenu-legal-dans-le-cms).

2. Laissez la CI lancer [`pnpm check:migrations`](../reference/pnpm-check-migrations.md). La commande applique chaque fichier `drizzle/*.sql` sur une base jetable, puis la supprime.

3. Attendez la base avec [`pnpm db:wait`](../reference/pnpm-db-wait.md). Réglez [`DB_WAIT_MAX_ATTEMPTS`](../reference/DB_WAIT_MAX_ATTEMPTS.md) et [`DB_WAIT_DELAY_MS`](../reference/DB_WAIT_DELAY_MS.md) si la mise à disposition est lente.

4. Appelez [`pnpm db:baseline`](../reference/pnpm-db-baseline.md) uniquement sur un schéma non vide dont toutes les tables attendues sont présentes. [Baseline d'un schéma existant](../learn.md#baseline-dun-schema-existant).

5. Appliquez [`pnpm db:migrate`](../reference/pnpm-db-migrate.md) avant l'application. Vérifiez ensuite avec [`pnpm db:check`](../reference/pnpm-db-check.md).

## Résultat complet

```text
# Sur la branche : migration Drizzle commitée
# CI : pnpm check:migrations

pnpm db:wait
pnpm db:baseline   # uniquement si le schéma existe déjà et est complet
pnpm db:migrate
pnpm db:check
```

La base est à jour avant que l'application ne démarre.
