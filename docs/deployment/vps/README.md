# Déployer sur un VPS

Cette page est le point d'entrée du parcours VPS. Le guide existant est conservé à son emplacement historique pendant la migration afin de ne pas casser ses liens.

- [Guide actuel VPS IONOS](../../operations/guides/deployer-sur-vps-ionos.md)
- [Vérifications de déploiement](../verification.md)
- [Limites connues](../known-limits.md)

## Choisir le mode d'installation

Le dépôt contient deux approches à distinguer :

- **Node standalone + systemd + Caddy** : procédure décrite dans le guide IONOS existant.
- **Docker Compose** : stack décrite dans `docker-compose.yml`, avec PostgreSQL, migrations, stockage persistant et Caddy.

Le guide IONOS s'appuie sur des sources officielles IONOS Cloud (DCD/Compute Engine). Ne pas supposer que les mêmes écrans existent dans toutes les offres VPS IONOS grand public.

## Niveau de validation

La CI vérifie le build Node standalone et un smoke test de production. Elle valide aussi la syntaxe du Caddyfile. Cela ne prouve pas qu'une installation a été réalisée sur un VPS réel. Le build Docker et la stack Compose complète ne sont pas réputés validés tant qu'un job dédié ne les exécute pas.