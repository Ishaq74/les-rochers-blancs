# Première installation sur un VPS Linux

Ce parcours crée un nouvel environnement VPS. Il ne supprime ni ne remplace un environnement existant. Les mises à jour d'un service déjà installé et les restaurations relèvent des runbooks Operations et de la procédure spécifique à la plateforme.

## Statut de qualification

| Contrôle | État connu |
|---|---|
| Référence documentaire | Sources IONOS/VPS consultées le 18 décembre 2026, complétées le 1er janvier 2027 sur le SMTP sortant ; code de référence initial audité au commit `d9ac65dfb2a4` du 29 décembre 2026. |
| Branche/commit déployé sur un VPS réel | Aucun déploiement VPS réel de cette branche n'est consigné. |
| Build | Build Node standalone et smoke test local de l'artefact réussis dans le workflow #53230044913 sur le commit `308ad460a10a43fa774ddb4028930967f7c6089c` (2 janvier 2027). |
| Runtime hébergé | systemd, permissions, Caddy, DNS, TLS et firewall non testés sur le VPS cible. |
| Services externes | PostgreSQL, SMTP réel et stockage durable à vérifier sur l'environnement choisi. |
| Sauvegarde/restauration | Round-trip automatisé PostgreSQL 17 + archives uploads/factures synthétiques réussi en CI (workflow #53230044913). Aucun exercice de restauration sur le VPS cible n'a été exécuté. |
| Limites restantes | L'offre exacte IONOS doit être identifiée ; les sources DCD concernent IONOS Cloud, pas toutes les offres VPS grand public. |
| Validation CI (02/01/2027) | Workflow #53230044913 sur le commit `308ad460a10a43fa774ddb4028930967f7c6089c` : contrôles docs, migrations, tests, build et smoke tests passés ; l'essai isolé de restauration PostgreSQL + archives de fichiers synthétiques a réussi. Le runtime et la restauration sur la plateforme réelle restent non testés. |

**Attention email sur un VPS IONOS géré dans Cloud Panel :** le SMTP sortant TCP 25 est bloqué par défaut. Utilisez le port documenté par le fournisseur SMTP réel et vérifiez l'envoi depuis l'hôte. Pour demander le déblocage de 25, IONOS exige un FQDN fixe, un PTR inverse, un SPF et une demande auprès du support ; une règle locale de firewall ne suffit pas. Voir [la recherche IONOS/SMTP](../../research/platforms/vps/ionos.md).


## Choisir le mode d'installation

- **Node standalone + systemd + Caddy** : recommandé quand tu veux gérer directement le processus Node et les services Linux. Suivre [VPS Linux — Node standalone, systemd et Caddy](node-systemd.md).
- **Docker Compose** : utiliser la stack monohôte décrite dans [VPS — Docker Compose](docker-compose.md). Le build Docker et la stack ne sont pas validés par la CI ; prévoir un hôte de test.

Ne mélange pas les commandes Node/systemd et Docker Compose dans une même installation.

## Préparer l'environnement

1. Identifier l'offre VPS et son système d'exploitation ; les sources IONOS Cloud ne décrivent pas nécessairement les offres VPS grand public.
2. Préparer un utilisateur de service non privilégié, un accès SSH, un firewall limité aux ports nécessaires, un nom de domaine et un certificat TLS.
3. Choisir PostgreSQL 17 local ou distant ; préparer une sauvegarde initiale et une destination distincte pour les uploads et documents de facturation.
4. Préparer les secrets hors du dépôt : `DATABASE_URL`, `BETTER_AUTH_SECRET`, `SITE_URL`, identité vendeur confirmée et fournisseur email réel. Voir [Configuration runtime](../../reference/runtime-configuration.md).

## Installation Node standalone

Suivre intégralement [Node/systemd/Caddy](node-systemd.md) pour installer le commit choisi, créer l'environnement, construire l'artefact, appliquer les migrations, configurer systemd et Caddy puis vérifier l'endpoint de santé.

## Installation Docker Compose

Suivre [le parcours Compose](docker-compose.md). Avant toute production, résoudre et tester le point non validé du bootstrap admin, construire la stack complète et tester les volumes et la restauration PostgreSQL + fichiers.

## Vérification après installation

- [Vérification du déploiement](../verification.md) — distinguer build, smoke test local et validation de l'hôte.
- [Checklist de production](../shared/production-checklist.md) — noter la date, le résultat et l'environnement de chaque contrôle.
- [Sauvegarde et restauration](../../operations/backup-restore/README.md) — ne pas déclarer la restauration fiable avant un exercice isolé portant sur la base et les fichiers.
