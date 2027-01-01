# Opérations et maintenance

Cette rubrique concerne une application déjà installée. Elle ne contient pas les Quick starts de première installation : ceux-ci sont dans [Déploiement](../deployment/README.md).

## Choisir une tâche

- [Concepts d'exploitation](concepts/README.md) — seed, administration, santé, cache et limites partagées.
- [Base de données](database/README.md) — attendre PostgreSQL, appliquer et vérifier les migrations, procédures propres à Render.
- [Maintenance récurrente](maintenance/README.md) — rotation des secrets, mises à jour runtime/dépendances, contrôle des journaux, SMTP, capacité DB et stockage.
- [Sauvegarde et restauration](backup-restore/README.md) — base, fichiers persistants, rétention et exercice de restauration.
- [Incidents](incidents/README.md) — diagnostic, correction, séparation rollback applicatif / migration / restauration.
- [Contenu](content/README.md) — changements éditoriaux dans le CMS et validation des mentions légales.

## Sources centrales

- [Variables runtime et build](../reference/runtime-configuration.md).
- [Commandes et scripts](../reference/commands.md).
- [Vérification CI et hébergement](../deployment/verification.md).

## Règles d'exploitation

Toute procédure à risque précise ses préconditions, permissions, sauvegardes, effets, critères d'arrêt, résultat attendu et retour arrière. Une présence de procédure ne prouve pas qu'un exercice réel a réussi ; consigner la date et le résultat de toute validation pratique.
