# Maintenance récurrente

Cette rubrique concerne un service déjà en production. Elle complète les runbooks d'incident et les procédures de premier déploiement ; elle ne remplace ni les contrôles du fournisseur ni un exercice réel de restauration.

## Tâches de maintenance

- [Routine d'exploitation](regular-maintenance.md) — contrôles planifiés, rotation des secrets, mises à jour de runtime/dépendances, journaux, SMTP, capacité DB et espace de stockage.

## Références utiles

- [Configuration runtime et de build](../../reference/runtime-configuration.md).
- [Commandes et scripts](../../reference/commands.md).
- [Sauvegarde et restauration](../backup-restore/README.md).
- [Santé, limitation de débit et cache](../concepts/health-and-observability.md).
- [Vérification du déploiement](../../deployment/verification.md).

Une tâche n'est considérée comme faite que lorsque sa date, son environnement, le résultat et les écarts sont consignés. Ne cochez pas une restauration ou une intégration hébergée sur la seule base d'un fichier de procédure.
