# Appliquer une migration

Ce guide décrit le cycle d'une migration Drizzle versionnée. Il s'applique à une base neuve comme à une base déjà en service, mais le baseline et la sauvegarde ne jouent pas le même rôle selon le cas.

## Références

- [PostgreSQL et migrations](../../deployment/shared/database-and-migrations.md)
- [Commande `db:wait`](../../reference/commands.md#pnpm-db-wait)
- [Baseline](../../reference/commands.md#pnpm-db-baseline)
- [Migration](../../reference/commands.md#pnpm-db-migrate)
- [Contrôle de la base](../../reference/commands.md#pnpm-db-check)

## Étapes

1. Créez la migration dans une branche et une PR. N'appliquez jamais une modification de schéma à la main en production.
2. Faites passer `pnpm check:migrations` et la CI. Ce contrôle applique les migrations sur une base jetable ; il ne valide pas une mise à niveau sur une copie de la base réelle. L'alias `pnpm check:migrations` charge `.env` ; pour un environnement sans ce fichier, exécutez directement `pnpm exec tsx scripts/check-migrations.ts` après avoir exporté `DATABASE_URL`.
3. Avant une migration de production, sauvegardez la base et les fichiers persistants concernés. Vérifiez que la sauvegarde est exploitable.
4. Fournissez au processus les variables de l'environnement cible, puis attendez PostgreSQL avec `pnpm db:wait` ou `pnpm exec tsx scripts/db-wait.ts`.
5. Lancez le baseline uniquement comme garde pour un schéma historique complet dont le journal Drizzle est vide. Sur une base neuve, la commande ne fait rien ; lorsque le journal est déjà aligné, elle ne doit pas marquer des migrations nouvelles comme appliquées.
6. Appliquez les migrations avec `pnpm db:migrate`, puis vérifiez avec `pnpm db:check`.

## Règles à respecter

- Ne lancez pas plusieurs migrations simultanément sur la même base.
- Ne lancez pas `drizzle-kit push` pour contourner le mécanisme de migration versionné.
- Une migration SQL appliquée peut être irréversible. Préférez un correctif vers l'avant à un rollback improvisé.
- Le passage de `check:migrations` ne prouve pas qu'une migration historique est compatible avec les données de production.
- Ne lancez pas le baseline sur une base partielle ou dont l'origine du schéma est inconnue.

## Exemple de séquence sans fichier .env

Les commandes directes supposent que les variables de l'environnement cible sont déjà exportées dans le processus. Elles évitent la dépendance à un fichier `.env` à la racine :

```bash
pnpm exec tsx scripts/db-wait.ts
pnpm exec tsx scripts/db-baseline.ts
pnpm exec drizzle-kit migrate
pnpm exec tsx scripts/db-check.ts
```

Les alias `pnpm db:baseline` et `pnpm db:check` définis dans `package.json` chargent explicitement `.env`. La commande de migration doit s'exécuter dans un environnement qui contient aussi le dossier `drizzle/`, `drizzle.config.ts` et les dépendances de développement nécessaires. Le conteneur runtime minimal ne les embarque pas ; ne lancez pas aveuglément une migration dans ce conteneur.

## Anciennes sections — compatibilité

## Ce que ça suppose

Voir [Références](#references) et [PostgreSQL et migrations](../../deployment/shared/database-and-migrations.md).

## Résultat complet

Voir [Exemple de séquence sans fichier .env](#exemple-de-sequence-sans-fichier-env).

## Sur la branche : migration Drizzle commitée

La migration est versionnée dans une branche et une PR ; voir [Étapes](#etapes).

## CI : pnpm check:migrations

Voir [Étapes](#etapes) : le contrôle doit réussir avant l'application sur une base de production.