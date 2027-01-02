# Déployer sur un VPS

- [Première installation](first-install.md) — choisir Node/systemd ou Docker Compose sans remplacer un environnement existant.

Deux modes d'installation sont documentés. Choisissez-en un et ne mélangez pas les commandes des deux modes.

- [Node standalone + systemd + Caddy](node-systemd.md) — serveur Linux avec PostgreSQL local ou distant.
- [Docker Compose](docker-compose.md) — stack de conteneurs avec PostgreSQL, migrations, Caddy et volumes persistants.
- [Périmètre IONOS](ionos.md) — ce que les sources IONOS disponibles documentent réellement.

## Niveau de validation

La CI vérifie le build Node standalone et un smoke test local de l'artefact. Elle valide aussi la syntaxe du Caddyfile. Elle ne prouve pas qu'une installation systemd/Caddy a fonctionné sur un VPS réel.

Le Dockerfile et le fichier Compose existent, mais le build Docker et la stack Compose complète ne sont pas validés par le workflow actuel. Vérifiez-les sur un hôte de test avant toute mise en production.

Voir [Vérification](../verification.md), [Limites connues](../known-limits.md) et [Checklist de production](../shared/production-checklist.md).