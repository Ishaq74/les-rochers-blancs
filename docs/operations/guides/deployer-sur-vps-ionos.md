# Déployer sur un VPS IONOS

> **Page historique conservée pour les anciens liens.** Pour une procédure à jour, choisir le parcours générique correspondant à l'installation et lire l'avertissement de périmètre IONOS.

## Résultat

Le dépôt prend en charge un build Node standalone et une stack Docker Compose. Les deux modes ont maintenant des guides distincts.

## Ce que ça suppose

Les sources IONOS consultées décrivent IONOS Cloud (DCD/Compute Engine) et ne prouvent pas que les mêmes écrans existent dans l'offre VPS grand public. Voir [Périmètre IONOS](../../deployment/vps/ionos.md).

## Étapes

- [Node standalone + systemd + Caddy](../../deployment/vps/node-systemd.md)
- [Docker Compose](../../deployment/vps/docker-compose.md)
- [Périmètre et accès IONOS](../../deployment/vps/ionos.md)

## Résultat complet

La CI vérifie un build Node et un smoke test local, mais ne prouve pas une installation sur un VPS réel. Voir [Vérification](../../deployment/verification.md).