# Sauvegarde et restauration

La sauvegarde doit couvrir les données relationnelles et les fichiers persistants. Un dump PostgreSQL seul n'est pas une sauvegarde complète du site.

- [Sauvegarder et restaurer](backup-and-restore.md) — portée, procédures de base, fichiers et contrôles après restauration.

Un exercice automatisé isolé couvrant PostgreSQL 17 et les archives de fichiers uploads/factures synthétiques a réussi dans le workflow #53230044913 du 2 janvier 2027 (commit `308ad460a10a43fa774ddb4028930967f7c6089c`). Ce test prouve le round-trip technique sur l'environnement CI jetable ; il ne valide pas encore la sauvegarde/restauration des volumes ou fichiers d'une instance VPS, Render ou Vercel réelle. Ces validations de plateforme doivent rester au statut « non testées » tant qu'elles n'ont pas été exécutées et consignées.
