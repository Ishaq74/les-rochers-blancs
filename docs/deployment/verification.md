# Vérification

Cette page sépare les contrôles exécutés automatiquement des validations qui nécessitent un environnement hébergé. Les commandes et les étapes de CI sont référencées dans [package.json](../../package.json) et [check.yml](../../.github/workflows/check.yml).

## Contrôles automatisés

| Contrôle | Ce qu'il prouve | Ce qu'il ne prouve pas |
|---|---|---|
| `pnpm audit --audit-level moderate` | L'audit des dépendances n'a pas trouvé de vulnérabilité connue au seuil configuré au moment du job. | Absence de toute vulnérabilité ou sécurité globale de l'application. |
| `pnpm check:migrations` | Les migrations versionnées sont applicables sur une base jetable selon le script. | Compatibilité sans interruption avec une base de production existante ou capacité de rollback. |
| `pnpm check` | Typecheck, contrôles i18n/contraste/contrats, tests et contrôle documentaire passent. | Exactitude des procédures d'hébergeur ou disponibilité d'une production réelle. |
| `pnpm build` | Le build Node standalone est produit. | Déploiement, stockage persistant, DNS ou TLS d'un hôte réel. |
| `node scripts/prod-smoke.mjs` | L'artefact Node démarre localement et les contrôles publics définis par le script répondent. | Reverse proxy réel, réseau, emails externes ou comportement d'un hébergeur. |
| `ASTRO_ADAPTER=vercel pnpm build` | L'artefact Vercel est construit. | Runtime Vercel, fonctions déployées, stockage, migrations ou domaine réel. |
| Validation Caddy en CI | Le fichier Caddy est syntaxiquement valide avec la version utilisée par le job. | Certificat TLS, routage et headers réellement servis sur un VPS. |

## Cibles de build

Commandes exécutées par la CI sur les artefacts correspondants :

- Build Node standalone : `pnpm build`.
- Smoke test du serveur Node construit : `node scripts/prod-smoke.mjs`.
- Build Vercel séparé : `ASTRO_ADAPTER=vercel pnpm build`.

Voir les parcours [VPS Node](vps/README.md), [Render](render/README.md) et [Vercel](vercel/README.md). Le build Vercel ne valide pas le runtime hébergé ni le stockage durable.

## Cibles et maturité

| Cible | Preuve disponible | Validation encore nécessaire |
|---|---|---|
| VPS Node standalone | Build Node et smoke test de production local en CI. | Installation sur le VPS cible, systemd, permissions, DNS/TLS, reverse proxy et test de restauration. |
| VPS Docker Compose | Syntaxe Caddy validée ; configuration Compose et Dockerfile présents dans le dépôt. | Build Docker réel et démarrage complet de la stack Compose avec volumes, migrations, health checks et sauvegardes. |
| Render Docker | Guides et références Render présents ; comportement applicatif et build Node vérifiés en CI. | Build de l'image Docker, exécution des migrations dans le bon contexte, disque persistant, déploiement et smoke test Render réels. |
| Vercel SSR | Build Vercel exécuté en CI. | Smoke runtime réel, auth, migrations, stockage externe durable, uploads et documents de facturation. |

Ne pas présenter une cible comme « validée en production » sur la seule base d'un build CI.

## Contrôles publics du smoke test

Ces chemins sont vérifiés par [prod-smoke.mjs](../../scripts/prod-smoke.mjs) sur l'artefact Node local :

| Chemin | Ce que ça prouve |
|---|---|
| `/api/health` | Le serveur répond `200` et le corps indique `status=ok`. |
| `/fr/legal` | La page légale répond et ne contient pas les placeholders recherchés par le smoke test. |
| `/sitemap-index.xml` | Le sitemap répond en XML, utilise l'origine configurée et ne contient pas localhost. |
| `/robots.txt` | Le fichier répond en texte, pointe vers le sitemap attendu et ne contient pas localhost. |

La règle de health check Render est décrite dans [Health checks](render/reference/health-checks.md). Le smoke test ne remplace pas un contrôle sur le domaine public réel.

## Vérifications manuelles avant mise en ligne

- [ ] Le domaine résout vers la plateforme attendue.
- [ ] HTTPS et le certificat sont valides.
- [ ] `/api/health` répond depuis l'extérieur.
- [ ] Les logs ne révèlent pas d'erreur de démarrage ou de migration.
- [ ] Une connexion admin fonctionne.
- [ ] Un email transactionnel de test est effectivement délivré.
- [ ] Un upload est conservé après redémarrage/redéploiement.
- [ ] Un document de facturation est généré, stocké et relu.
- [ ] Une sauvegarde de la base et des fichiers existe.
- [ ] Une restauration a été testée dans un environnement isolé.

Pour les règles communes, voir [Checklist de production](shared/production-checklist.md), [PostgreSQL et migrations](shared/database-and-migrations.md) et [Stockage persistant](shared/persistent-storage.md).

## Anciennes sections — compatibilité

Ces titres conservent les anciennes ancres documentaires. Les contenus actuels ont été renommés pour mieux séparer contrôles automatiques et validations hébergées.

## Commandes locales

Voir [Contrôles automatisés](#controles-automatises).

## Cibles de build

Voir [Cibles et maturité](#cibles-et-maturite).

## Contrôles publics

Voir [Contrôles publics du smoke test](#controles-publics-du-smoke-test).