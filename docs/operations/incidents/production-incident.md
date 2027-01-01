# Corriger en production

Ce guide s'applique à une application déjà déployée, quelle que soit la plateforme. Il sépare une correction de contenu, un correctif applicatif et une migration de base.

## Étapes

1. **Qualifier l'incident.** Vérifiez l'impact, l'heure de début, les utilisateurs concernés, les logs de l'hébergeur et `GET /api/health`. Ne redémarrez pas ou ne restaurez pas la base avant d'avoir préservé les éléments utiles au diagnostic.
2. **Correction de contenu.** Utilisez `/admin` pour modifier les données éditoriales. Ne modifiez pas les fichiers de seed pour corriger une valeur en production et ne relancez pas `pnpm db:seed` sans comprendre ses effets.
3. **Correction applicative.** Créez un commit, une branche et une PR. Laissez passer les contrôles CI. Déployez la version issue de la branche de production via le parcours de la plateforme : [VPS](../../deployment/vps/README.md), [Render](../../deployment/render/README.md) ou [Vercel](../../deployment/vercel/README.md).
4. **Changement de schéma.** Préparez une migration versionnée et suivez [Appliquer une migration](../database/apply-migration.md). Sauvegardez avant l'opération et vérifiez que le runtime de migration dispose des outils nécessaires.
5. **Décider d'un rollback.** Un retour arrière du code ne remet pas automatiquement la base à son ancien schéma. Si la migration n'est pas rétrocompatible, privilégiez un correctif vers l'avant ; une restauration de base n'est envisageable qu'avec une sauvegarde testée et un plan de perte de données accepté.
6. **Vérifier après correction.** Testez les parcours qui ont été touchés : authentification, email réel, upload, document de facturation, accès compte et isolation des données. Consignez le résultat et les limites restantes.

## Commandes de diagnostic

```bash
pnpm db:check
curl -fsS https://<DOMAINE_PUBLIC>/api/health
```

Le premier alias charge `.env` avec `tsx --env-file=.env` et exige donc ce fichier à la racine du dépôt. Si l'environnement cible injecte directement les variables et qu'aucun `.env` n'existe, exportez `DATABASE_URL` et exécutez `pnpm exec tsx scripts/db-check.ts`. Le second contrôle le corps de la réponse HTTP ; utilisez `curl -I` uniquement lorsque vous voulez examiner les en-têtes.

## Ce que le guide ne promet pas

- Un déploiement sans interruption sur une plateforme avec disque persistant.
- Un rollback automatique du schéma SQL.
- La restauration des uploads ou des PDF à partir d'une sauvegarde PostgreSQL seule.
- La disponibilité d'un APM ou d'un outil de suivi d'erreurs centralisé.

## Anciennes sections — compatibilité

## Ce que ça suppose

Voir [Étapes](#etapes) et [Commandes de diagnostic](#commandes-de-diagnostic).

## Résultat complet

Voir [Ce que le guide ne promet pas](#ce-que-le-guide-ne-promet-pas).