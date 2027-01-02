# Mettre à jour un déploiement Render

Cette procédure concerne une application Render déjà opérationnelle. Elle ne supprime ni le service, ni la base, ni le disque persistant.

## Avant de déployer

1. Vérifiez le commit qui sera livré et l'état de la CI.
2. Lisez les migrations incluses dans la version.
3. Sauvegardez PostgreSQL et les fichiers persistants si le changement touche les données, le stockage ou une opération risquée.
4. Vérifiez la compatibilité ascendante de la nouvelle application avec l'ancien schéma, surtout si le déploiement peut être annulé.
5. Confirmez que les variables Render requises existent toujours, notamment `SITE_URL`, `DATABASE_URL` et `PORT=4321`.
6. Si vous avez modifié le Dockerfile, vérifiez que `PORT`, `EXPOSE`, le `HEALTHCHECK` de l'image et le port attendu par Render restent cohérents.

## Si la version contient une migration

Le runtime Docker courant n'embarque pas l'outillage Drizzle. Exécutez la migration depuis une machine d'administration qui possède la version exacte du dépôt à déployer et ses dépendances de développement. Depuis la racine du dépôt, installez d'abord les dépendances :

```bash
pnpm install --frozen-lockfile
```

```bash
set -a
. ./.env.render
set +a

pnpm db:wait
pnpm exec tsx scripts/db-baseline.ts
pnpm exec drizzle-kit migrate
pnpm exec tsx scripts/db-check.ts
```

Les scripts npm `pnpm db:baseline` et `pnpm db:check` chargent explicitement `.env` ; pour `.env.render`, utilisez directement les scripts TS comme ci-dessus après export des variables. Le fichier doit être shell-compatible et protégé, ou les variables doivent être injectées par un gestionnaire de secrets. Ne lancez pas cette séquence simultanément depuis plusieurs opérateurs ou processus. Si l'opération échoue, arrêtez le déploiement applicatif et diagnostiquez la base avant toute nouvelle tentative.

## Déployer la version

1. Poussez ou fusionnez le commit validé sur la branche de production configurée dans Render.
2. Suivez le déploiement dans l'onglet Deploys et vérifiez les logs de build, de démarrage et de health check.
3. N'utilisez pas les procédures de suppression/recréation décrites dans [Reconstruction d'un environnement existant](rebuild-existing.md) pour une simple mise à jour.

## Après le déploiement

- Vérifiez `/api/health` depuis le domaine public.
- Vérifiez dans l'environnement du service que `PORT=4321` est toujours défini pour correspondre au Dockerfile actuel.
- Vérifiez la connexion admin, la lecture du contenu, les emails, les uploads et les documents de facturation selon les composants touchés.
- Confirmez que les fichiers du disque persistent toujours.
- Consignez le commit déployé, les résultats et les éventuelles limites.

## Particularité du disque Render

Un disque persistant est accessible à une seule instance et désactive le déploiement zero-downtime. Un déploiement peut donc entraîner une courte interruption. Ne promettez pas une mise à jour sans interruption pour cette configuration.

Références : [Render deploys](https://render.com/docs/deploys), [Persistent disks](https://render.com/docs/disks), [Postgres sur Render](reference/postgres.md).