# Première configuration Vercel

Cette page guide la création d'un projet Vercel et la production de l'artefact SSR. **Elle ne qualifie pas encore un déploiement applicatif complet en production** : le stockage durable des uploads et documents de facturation n'est pas intégré au code.

## Statut de qualification

| Contrôle | État connu |
|---|---|
| Référence documentaire | Sources Vercel/Astro initiales du 29 décembre 2026, complétées par une revalidation ciblée le 1er janvier 2027 ; code de référence initial audité au commit `d9ac65dfb2a4`. |
| Branche/commit déployé sur Vercel | Aucun runtime hébergé de cette branche n'est consigné. |
| Build | Artefact SSR Vercel construit avec `ASTRO_ADAPTER=vercel` dans le workflow #53230044913 sur le commit `308ad460a10a43fa774ddb4028930967f7c6089c` (2 janvier 2027). |
| Runtime hébergé | Smoke test réel, auth et comportement des fonctions non testés. |
| Services externes | PostgreSQL externe, SMTP réel et stockage objet non qualifiés ; le stockage objet durable n'est pas encore intégré au code. |
| Sauvegarde/restauration | Round-trip CI PostgreSQL 17 + archives uploads/factures synthétiques réussi (workflow #53230044913). Aucun runtime Vercel, stockage objet ou mécanisme de restauration Vercel réel n'a été testé. |
| Limites restantes | Tant que le stockage objet n'est pas intégré et testé, cette cible ne peut pas être déclarée production-ready pour uploads et documents de facturation. |
| Validation CI (02/01/2027) | Workflow #53230044913 sur le commit `308ad460a10a43fa774ddb4028930967f7c6089c` : contrôles docs, migrations, tests, build et smoke tests passés ; l'essai isolé de restauration PostgreSQL + archives de fichiers synthétiques a réussi. Le runtime et la restauration sur la plateforme réelle restent non testés. |


## 1. Préparer le projet

1. Vérifier la branche et le commit exact qui seront construits.
2. Importer le dépôt GitHub dans Vercel.
3. Choisir Astro comme Framework Preset si Vercel ne le détecte pas automatiquement.
4. Garder le Root Directory à la racine du dépôt.
5. Pour le build de cette cible, définir `ASTRO_ADAPTER=vercel`. La commande reste `pnpm build`, sauf si le preset détecté impose un réglage différent.

La configuration détaillée est dans [Build SSR, runtime et stockage](runtime-and-storage.md).

## 2. Configurer les variables runtime

Définir au minimum les secrets et valeurs runtime nécessaires au projet :

- `DATABASE_URL` vers une base PostgreSQL distante avec TLS ;
- `BETTER_AUTH_SECRET`, propre à cet environnement ;
- `SITE_URL`, égale à l'origine HTTPS exacte du déploiement ;
- les variables du fournisseur email réellement choisi ;
- l'identité vendeur confirmée pour les flux de facturation.

Ne pas réutiliser automatiquement les valeurs Production dans les déploiements Preview. Voir [Configuration runtime et de build](../../reference/runtime-configuration.md).

## 3. Préparer la base et les migrations

Vercel ne doit pas être supposé fournir le dépôt et les outils Drizzle à l'instance de fonction. Exécuter les migrations depuis un environnement d'administration qui possède le commit exact, `drizzle/`, `drizzle.config.ts`, les dépendances nécessaires et l'accès réseau à PostgreSQL. Suivre [PostgreSQL et migrations](../shared/database-and-migrations.md).

## 4. Condition bloquante : stockage durable

Le filesystem local des fonctions Vercel ne constitue pas un stockage durable pour `UPLOADS_DIR` ou `INVOICE_DOCUMENTS_DIR`. Le projet doit intégrer un stockage objet/externe et le tester avant d'activer les flux d'upload ou de facturation en production.

**Tant que cette intégration n'existe pas**, limiter cette procédure à la qualification du build SSR ou à un aperçu sans flux qui écrivent des fichiers durables. Ne pas annoncer Vercel comme une cible de production applicative prête.

## 5. Vérifier et consigner

Consulter [Vérification du déploiement](../verification.md). Après intégration du stockage externe, tester le runtime hébergé, l'authentification, les uploads, les documents de facturation, les emails, les sauvegardes et une restauration réelle avant de modifier le statut de qualification.
