# Reconstruire Render depuis zéro — guide complet

> **AVERTISSEMENT — GUIDE HISTORIQUE DE RECONSTRUCTION DESTRUCTIVE.** Ce document contient des étapes de suppression d'un Web Service et d'une base PostgreSQL. Il ne doit pas servir à une installation normale ni à une mise à jour. Utilisez plutôt [Première installation](render/first-install.md) ou [Mise à jour](render/updates.md). Pour une reconstruction volontaire, commencez par [la procédure de sécurité actuelle](render/rebuild-existing.md), testez une restauration et sauvegardez aussi les fichiers du disque persistant.

Ce document est conservé temporairement afin de préserver les liens et les éléments de recherche de la procédure historique. Il n'est plus le point d'entrée canonique. Les limites de la plateforme et les sources sont dans [Références Render](render/reference/README.md) et [Recherche](../research/README.md).

## Avant d'utiliser ce document

- Une suppression de base Render supprime les données ; Render ne conserve pas ses sauvegardes après suppression.
- La sauvegarde PostgreSQL ne couvre pas les fichiers du disque persistant.
- Un disque Render est attaché à une seule instance et désactive les déploiements zero-downtime.
- Le runtime de ce dépôt ne contient pas l'outillage Drizzle.
- Les plans, limites et libellés de l'interface doivent être revérifiés dans la documentation officielle actuelle.

## Parcours canoniques

- [Installation initiale](render/first-install.md)
- [Mise à jour](render/updates.md)
- [Migrations](render/migrations.md)
- [Disque persistant](render/persistent-disk.md)
- [Reconstruction d'un environnement existant](render/rebuild-existing.md)

## Historique

Le détail ci-dessous est gardé comme référence historique. Ne l'exécutez pas sans avoir d'abord suivi les étapes de sauvegarde/restauration de la procédure canonique ci-dessus.

---

## 0. Lis ceci avant de commencer

Ce chapitre conserve l'avertissement original. Les étapes suivantes décrivent une suppression/recréation, non une simple publication.

## Étape 1 — Sauvegarder avant de supprimer

Avant toute suppression, sauvegardez PostgreSQL et les fichiers du disque persistant séparément. Testez la restauration dans un environnement isolé.

## Étape 2 — Supprimer l'ancien environnement

Cette section historique décrit des opérations destructives. Ne l'exécutez qu'après avoir confirmé les ressources concernées et la restauration.

## Étape 3 — Créer la nouvelle base Postgres

Voir la procédure détaillée actuelle : [Première installation Render](render/first-install.md).

## Étape 4 — Récupérer la chaîne de connexion

Consultez [Postgres sur Render](render/reference/postgres.md) pour les URL internes/externes et les règles TLS. Ne publiez jamais la chaîne.

## Étape 5 — Créer le Web Service

Voir [Première installation Render](render/first-install.md).

## Étape 6 — Définir les variables d'environnement

Utilisez [Configuration commune](shared/configuration.md) et le tableau de variables dans [Première installation Render](render/first-install.md).

## Étape 7 — Définir le Health Check Path

Le chemin utilisé par le projet est `/api/health`. Voir [Health checks Render](render/reference/health-checks.md).

## Étape 8 — Migrations et données sur la base neuve

Voir [Migrations Drizzle sur Render](render/migrations.md). L'image `runtime` ne contient pas les fichiers Drizzle, les scripts ni `drizzle-kit`.

## Étape 9 — Vérification finale

Voir [Vérification](verification.md) et [Checklist de production](shared/production-checklist.md).

## Étape 10 — Si ça ne marche pas

Consultez les [Health checks Render](render/reference/health-checks.md), les logs du service, puis [les limites connues](known-limits.md).

## Étape 11 — Ce qui reste après la reconstruction

Aucune reconstruction n'est terminée tant que base, fichiers, domaine, emails et documents de facturation n'ont pas été vérifiés. Gardez les ressources précédentes jusqu'à la confirmation de la bascule.

## Assistant interactif (optionnel)

L'assistant de reconstruction est historique ; ne lancez pas de script qui supprime des ressources sans avoir lu [la procédure de reconstruction](render/rebuild-existing.md).

## Sources

Les sources officielles et leurs limites sont conservées dans [Postgres](render/reference/postgres.md), [Web Service](render/reference/web-service.md), [Health checks](render/reference/health-checks.md) et [Domaines](render/reference/domains.md).