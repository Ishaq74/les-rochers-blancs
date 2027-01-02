# Anciennes fiches de configuration — compatibilité

Ce dossier conserve les anciens chemins de fiches unitaires afin de ne pas casser les liens documentaires. **Ces fichiers ne sont pas des sources de vérité distinctes.**

Les références canoniques sont :

- [Configuration runtime et de build](../../../reference/runtime-configuration.md) — inventaire des variables, phases build/runtime, secret/public, défauts, lectures du code et cibles.
- [Commandes et scripts](../../../reference/commands.md) — commandes exactes, effets, préconditions, risques, idempotence et disponibilité CI.

Les anciennes fiches ci-dessous renvoient vers leurs ancres dans la référence centrale :

- [ASTRO_ADAPTER](ASTRO_ADAPTER.md)
- [BETTER_AUTH_SECRET](BETTER_AUTH_SECRET.md)
- [DATABASE_URL](DATABASE_URL.md)
- [DB_WAIT_DELAY_MS](DB_WAIT_DELAY_MS.md)
- [DB_WAIT_MAX_ATTEMPTS](DB_WAIT_MAX_ATTEMPTS.md)
- [HOST](HOST.md)
- [PGSSLMODE](PGSSLMODE.md)
- [PORT](PORT.md)
- [SITE_URL](SITE_URL.md)
- [UPLOADS_DIR](UPLOADS_DIR.md)

Les particularités de configuration propres à une cible restent dans son guide de déploiement. Toute nouvelle définition transversale doit être ajoutée à la référence centrale, pas copiée dans une de ces fiches de compatibilité.
