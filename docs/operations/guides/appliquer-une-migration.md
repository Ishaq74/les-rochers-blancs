# Appliquer une migration

Ce guide décrit le cycle d'une migration Drizzle versionnée. Il s'applique à une base neuve comme à une base déjà en service, mais le baseline et la sauvegarde ne jouent pas le même rôle selon le cas.

## Références

- [PostgreSQL et migrations](../../deployment/shared/database-and-migrations.md)
- [Commande `db:wait`](../reference/pnpm-db-wait.md)
- [Baseline](../reference/pnpm-db-baseline.md)
- [Migration](../reference/pnpm-db-migrate.md)
- [Contrôle de la base](../reference/pnpm-db-check.md)

## Étapes

1. Créez la migration dans une branche et une PR. N'appliquez jamais une modification de schéma à la main en production.
2. Faites passer `pnpm check:migrations` et la CI. Ce contrôle applique les migrations sur une base jetable ; il ne valide pas une mise à niveau sur une copie de la base réelle.
3. Avant une migration de production, sauvegardez la base et les fichiers persistants concernés. Vérifiez que la sauvegarde est exploitable.
4. Fournissez au processus les variables de l'environnement cible, puis attendez PostgreSQL avec `pnpm db:wait`.
5. Lancez `pnpm db:baseline` uniquement comme garde pour un schéma historique complet dont le journal Drizzle est vide. Sur une base neuve, la commande ne fait rien ; lorsque le journal est déjà aligné, elle ne doit pas marquer des migrations nouvelles comme appliquées.
6. Appliquez `pnpm db:migrate` puis vérifiez avec `pnpm db:check`.
7. Déployez la version applicative compatible avec le nouveau schéma et surveillez les logs et les parcours fonctionnels.

## Règles à respecter

- Ne lancez pas plusieurs migrations simultanément sur la même base.
- Ne lancez pas `drizzle-kit push` pour contourner le mécanisme de migration versionné.
- Une migration SQL appliquée peut être irréversible. Préférez un correctif vers l'avant à un rollback improvisé.
- Le passage de `check:migrations` ne prouve pas qu'une migration historique est compatible avec les données de production.
- Ne lancez pas le baseline sur une base partielle ou dont l'origine du schéma est inconnue.

## Exemple de séquence

Les commandes ci-dessous supposent que les variables de l'environnement cible, notamment `DATABASE_URL`, sont déjà exportées dans le processus :

```bash
pnpm db:wait
pnpm db:baseline
pnpm db:migrate
pnpm db:check
```

La commande de migration doit s'exécuter dans un environnement qui contient aussi le dossier `drizzle/`, `drizzle.config.ts` et les dépendances de développement nécessaires. Le conteneur runtime minimal ne les embarque pas ; ne lancez pas aveuglément une migration dans ce conteneur.