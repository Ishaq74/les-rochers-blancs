# Limites connues

Cette page distingue les limites du dépôt, les éléments documentés mais non exécutés en environnement hébergé, et les fonctions qui exigent un service externe. Une procédure écrite n'est pas une preuve de fonctionnement réel.

## Déploiement et hébergement

- Le dépôt ne contient pas de `render.yaml` : la configuration Render est réalisée dans le tableau de bord.
- Le build Vercel passe en CI, mais aucun smoke test de runtime Vercel n'est établi ici.
- Le build Docker et la stack Docker Compose complète ne sont pas validés par le contrôle CI décrit dans [Vérification](verification.md).
- Le build Node standalone et le smoke test local ne prouvent pas qu'un VPS réel a été installé, que systemd redémarre le service ou que Caddy sert effectivement le trafic.
- Les sources IONOS citées dans le guide VPS décrivent IONOS Cloud (DCD/Compute Engine) ; elles ne démontrent pas que les mêmes écrans existent dans l'offre VPS grand public.
- Le dépôt ne démontre pas un déploiement Render réel récent. La documentation Render doit être relue contre les pages officielles avant une opération.

## Base et migrations

- L'image Docker runtime est minimale et ne contient pas l'outillage Drizzle ; ne pas supposer qu'une commande de migration lancée dans ce runtime dispose des fichiers nécessaires.
- Le chemin exact des migrations Render doit être vérifié contre l'image réellement utilisée et la commande de pré-déploiement configurée.
- `pnpm check:migrations` vérifie l'applicabilité sur une base jetable, pas une migration sans interruption ni un retour arrière sur production.
- Une restauration de base doit être testée ; l'existence d'une sauvegarde ou d'un export n'en garantit pas l'exploitabilité.

## Stockage et services externes

- Docker Compose conserve uploads et factures dans des volumes nommés ; les sauvegardes doivent inclure ces volumes.
- Render exige un disque persistant adapté au chemin de stockage configuré. Les contraintes du disque choisi (instance, disponibilité et stratégie de déploiement) doivent être relues dans la documentation Render actuelle.
- Vercel ne doit pas être considéré comme un stockage persistant pour les uploads et les PDF ; prévoir un stockage externe durable avant d'activer ces flux en production.
- Le mode email `LOG` ne délivre pas de message. Un fournisseur SMTP/API réel doit être configuré et testé pour les flux qui envoient des emails.
- Render bloque le port sortant TCP `25` sur tous ses services et les ports SMTP `465/587` sur les Web Services Free. Une instance Free doit utiliser l'API REST du fournisseur ; `NODEMAILER` SMTP sur `465/587` nécessite un service payant. De plus, un Web Service Free ne peut pas attacher de disque persistant, requis par ce dépôt pour les uploads et documents de facturation. Source : [Render — Outbound Connection Limits](https://render.com/docs/outbound-connections) et [Deploy for Free](https://render.com/docs/free).

## Facturation et conformité

- Les outils de validation XSD, Schematron EN 16931 et PDF/A ne sont pas tous présents dans l'image runtime actuelle ; les validations disponibles en CI ne prouvent pas que chaque émission de production sera officiellement validée.
- Aucune conformité NF525/NF203 ni transmission à une plateforme agréée n'est revendiquée par l'ADR de facturation.
- Les identifiants légaux du vendeur doivent être confirmés par le propriétaire ; la documentation technique ne constitue pas une validation juridique ou fiscale.

## Observabilité et exploitation

- Aucun APM ni suivi d'erreurs centralisé n'est établi par les contrôles documentés ; prévoir une stratégie de logs, alertes et rétention.
- L'invalidation du cache de fraîcheur est locale au processus ; plusieurs replicas peuvent temporairement servir des données CMS périmées.
- La syntaxe Caddy validée en CI ne prouve pas que DNS, TLS, reverse proxy et headers sont corrects sur le serveur cible.

## Procédures à risque

- [RENDER-DE-A-Z.md](RENDER-DE-A-Z.md) et [from-zero.md](from-zero.md) décrivent une reconstruction qui supprime des ressources. Ce ne sont pas des guides de mise à jour ordinaire.
- Avant suppression ou restauration, vérifier une sauvegarde exploitable de la base **et** des fichiers ; consigner un plan de retour arrière.

Voir aussi [Vérification](verification.md), [Checklist de production](shared/production-checklist.md), [PostgreSQL et migrations](shared/database-and-migrations.md) et [Stockage persistant](shared/persistent-storage.md).