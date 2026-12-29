# Reconstruire depuis zéro

> **Page historique conservée pour les anciens liens.** La procédure est désormais séparée entre première installation, mise à jour et reconstruction. N'exécutez pas cette page comme un runbook autonome.

## 1. Avant de supprimer : exporter ou sauvegarder

Lisez impérativement [Reconstruction d'un environnement Render existant](render/rebuild-existing.md#avant-toute-suppression). La base PostgreSQL et les fichiers du disque persistant doivent être sauvegardés séparément ; une restauration doit être testée avant suppression.

## 2. Supprimer l'ancien Web Service et l'ancienne Postgres

Aucune suppression n'est requise pour une première installation ou une mise à jour. Pour une reconstruction réelle, suivez les contrôles de sauvegarde et de retour arrière de [la procédure canonique de reconstruction](render/rebuild-existing.md).

## 3. Créer la nouvelle Postgres

Pour créer un nouvel environnement sans supprimer l'existant, suivez [Première installation sur Render](render/first-install.md). Cette procédure utilise une base distincte et ne touche pas aux données de production actuelles.

## 4. Créer le Web Service

Les champs Docker, la branche, le contexte et la région sont décrits dans [Première installation](render/first-install.md#4-creer-le-web-service-docker).

## 5. Définir les variables d'environnement

La source de vérité des variables du projet est [`.env.example`](../../.env.example). La procédure d'installation indique celles à configurer dans Render et celles qui ne sont pas nécessaires sur cette plateforme.

## 6. Définir le `Health Check Path`

Le chemin applicatif retenu est `/api/health`. Voir [Health checks Render](render/reference/health-checks.md) et [Première installation](render/first-install.md#7-configurer-le-health-check-et-le-domaine).

## 7. Migrations : décision à prendre

Le runtime Docker courant n'embarque pas l'outillage Drizzle. La procédure validée dans la documentation du dépôt exécute les migrations depuis une machine d'administration : [Migrations Drizzle sur Render](render/migrations.md).

## 8. Vérifier

Utilisez la [Vérification du déploiement](verification.md) et la [Checklist de production](shared/production-checklist.md). Le build CI seul ne prouve pas qu'un déploiement Render réel a été effectué.

---

**Liens canoniques :** [Installation initiale](render/first-install.md) · [Mise à jour](render/updates.md) · [Reconstruction](render/rebuild-existing.md).