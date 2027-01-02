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

## Procédure de reconstruction contrôlée

Une reconstruction conservant les données doit se dérouler en parallèle de l'environnement existant jusqu'à validation. Ne transformez pas ce guide en suppression « from zero » immédiate.

1. **Geler le périmètre.** Notez le workspace, les IDs du Web Service, de Postgres, du disque et du domaine, la branche/sha de code visés, les variables runtime, le plan de bascule et la fenêtre d'interruption. Confirmez si l'objectif est une reconstruction avec conservation des données ou un reset explicitement assumé.
2. **Sauvegarder et éprouver.** Exportez ou restaurez PostgreSQL vers une nouvelle instance, selon les possibilités du plan, et copiez séparément les fichiers du disque. Testez la restauration de la base et des fichiers dans un environnement isolé. Si la restauration échoue ou si les sauvegardes ne sont pas indépendantes des ressources à remplacer, **arrêtez** : ne supprimez rien.
3. **Créer les ressources de remplacement.** Créez la nouvelle base et le nouveau Web Service dans la région prévue, sans supprimer les ressources existantes. Configurez l'image Docker, le port, les variables, le fournisseur email et le health check selon [Première installation](first-install.md). Ne laissez pas l'installation initiale exécuter un baseline sur une base restaurée sans avoir vérifié l'état du journal Drizzle.
4. **Restaurer les données et les fichiers.** Restaurez le dump/PITR sur la nouvelle base, puis les répertoires uploads et factures dans les chemins configurés. Un disque persistant Render ne peut être attaché qu'à un seul service à la fois : pour conserver les deux environnements pendant les tests, copiez les fichiers vers un disque de remplacement plutôt que de déplacer trop tôt le disque de production.
5. **Migrer et vérifier.** Exécutez les migrations versionnées depuis un environnement qui contient le dossier `drizzle/`, `drizzle.config.ts` et Drizzle Kit ; le conteneur runtime minimal ne les embarque pas. Vérifiez `/api/health`, l'authentification, les comptes, les images, les uploads, les documents/factures, les emails réels et les journaux. Comparez les volumes et les enregistrements critiques à la source.
6. **Basculer sans supprimer.** Faites confirmer le résultat par le propriétaire, puis basculez le domaine/le trafic vers le nouveau service selon le processus de la plateforme. Les déploiements avec disque persistant ne sont pas zero-downtime ; prévoyez la coupure et validez DNS/TLS/health check.
7. **Retirer les anciennes ressources seulement après accord.** Conservez le service, la base et le disque d'origine pendant la période de vérification décidée. Avant suppression, contrôlez une dernière fois la nouvelle application et ses fichiers, vérifiez une sauvegarde indépendante récente et obtenez une confirmation explicite du propriétaire. La suppression de Postgres détruit les données de cette instance et Render n'en conserve pas les backups après suppression.

### Critères d'arrêt

Arrêtez la procédure si l'ID d'une ressource ne correspond pas à l'inventaire, si le backup n'est pas restaurable, si les fichiers ne sont pas présents, si la nouvelle application ne passe pas les contrôles métier, si le domaine n'est pas prêt, ou si le propriétaire n'a pas confirmé la bascule et la suppression. Ne compensez pas un échec en supprimant l'ancien environnement.

La copie historique complète du guide de décembre 2026 est conservée dans [l'archive datée](../../archive/deployment-render-a-z-2026-12-29.md) pour la traçabilité. La procédure à suivre reste ce runbook ; l'archive ne doit pas être exécutée.

## Références officielles à reconsulter

- [Render Postgres Recovery and Backups](https://render.com/docs/postgresql-backups)
- [Render Persistent Disks](https://render.com/docs/disks)
- [Deploying on Render](https://render.com/docs/deploys)
- [Deleting a Postgres database](reference/postgres.md#6-supprimer-la-base)

## Contrôle final

Aucune ressource historique n'est supprimée tant que la nouvelle base, les fichiers, les emails, les documents de facturation et les accès ne sont pas testés. Gardez l'ancienne ressource jusqu'à ce que le propriétaire confirme que la bascule est complète.