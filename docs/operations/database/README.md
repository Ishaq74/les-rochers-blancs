# Base de données

Guides d'exploitation PostgreSQL et migrations sur une application déjà installée.

- [Appliquer une migration](apply-migration.md) — sauvegarde, préconditions, baseline, application et contrôle.
- [Vérifier PostgreSQL sur Render](providers/render.md) — contrôle de la connexion Render et du health endpoint.
- [PostgreSQL et migrations](../../deployment/shared/database-and-migrations.md) — concepts communs et limites des contextes d'exécution.
- [Commandes DB](../../reference/commands.md) — effets et préconditions exacts.

Ne confondez pas rollback applicatif, migration compensatoire et restauration de base. Une migration déjà appliquée n'est pas automatiquement annulée par le retour à un ancien commit.
