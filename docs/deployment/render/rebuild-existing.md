# Reconstruction d'un environnement Render existant

> **Attention — opération potentiellement destructive.**

Ce parcours n'est **pas** la procédure normale d'installation ou de mise à jour. Pour déployer une nouvelle version en conservant les données, suivre [Mettre à jour un déploiement Render](updates.md).

## Avant toute suppression

Supprimer une base Render supprime ses données ; Render ne conserve pas ses sauvegardes après suppression de l'instance. Ne commencez pas par supprimer le service ou PostgreSQL.

1. Identifiez les ressources exactes : workspace, service, base, domaine et disque.
2. Téléchargez une sauvegarde logique de la base ou préparez une restauration PITR sur une nouvelle instance, selon le plan.
3. Sauvegardez séparément les fichiers du disque persistant : uploads et documents de facturation.
4. Testez la restauration de la base et des fichiers dans un environnement isolé.
5. Consignez l'origine de la sauvegarde, la date, les ressources cibles, la stratégie DNS et le plan de retour arrière.
6. Faites confirmer explicitement la fenêtre d'interruption et la perte de données potentielle.

## Choisir la bonne opération

| Besoin | Procédure |
|---|---|
| Publier une nouvelle version du code | [Mise à jour](updates.md) |
| Installer un nouvel environnement sans toucher à la production | [Première installation](first-install.md) dans un nouveau service et une base distincte |
| Remplacer le Web Service en conservant PostgreSQL | Préparer et tester le nouveau service ; vérifier les contraintes du disque attaché avant de basculer |
| Recréer PostgreSQL | Créer une nouvelle base, restaurer/valider les données, puis basculer l'application ; ne supprimer l'ancienne base qu'après validation |
| Supprimer volontairement un environnement | Continuer uniquement après sauvegardes testées et accord explicite du propriétaire |

## Reconstruire sans perte de données

La stratégie la plus sûre consiste à créer une ressource de remplacement distincte, restaurer ou réutiliser les données de façon contrôlée, valider le nouveau service, puis basculer le domaine. Un disque persistant Render ne peut être attaché qu'à un seul service à la fois ; son transfert peut donc nécessiter une copie contrôlée des fichiers. Les déploiements avec disque ne sont pas zero-downtime.

La copie historique complète du guide de décembre 2026 est conservée dans [l'archive datée](../../archive/deployment-render-a-z-2026-12-29.md) pour la traçabilité. La procédure à suivre reste ce runbook ; l'archive ne doit pas être exécutée.

## Références officielles à reconsulter

- [Render Postgres Recovery and Backups](https://render.com/docs/postgresql-backups)
- [Render Persistent Disks](https://render.com/docs/disks)
- [Deploying on Render](https://render.com/docs/deploys)
- [Deleting a Postgres database](reference/postgres.md#6-supprimer-la-base)

## Contrôle final

Aucune ressource historique n'est supprimée tant que la nouvelle base, les fichiers, les emails, les documents de facturation et les accès ne sont pas testés. Gardez l'ancienne ressource jusqu'à ce que le propriétaire confirme que la bascule est complète.