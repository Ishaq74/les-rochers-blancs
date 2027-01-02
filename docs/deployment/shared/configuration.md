# Configuration commune

Cette page rassemble les règles qui s'appliquent aux environnements de production. Les références détaillées restent dans `docs/operations/reference/` tant que leur migration n'est pas terminée.

## Variables indispensables

| Variable | Rôle | Règle |
|---|---|---|
| `DATABASE_URL` | Connexion PostgreSQL | Secret ; utiliser TLS explicite pour une base distante en production (`?sslmode=require`). |
| `BETTER_AUTH_SECRET` | Signature/session better-auth | Au moins 32 caractères aléatoires ; ne jamais versionner. |
| `SITE_URL` | Origine publique canonique | URL absolue HTTP(S), sans identifiants ni chemin ; HTTPS en production. |
| `SMTP_PROVIDER` et paramètres associés | Envoi des emails | `LOG` ne délivre pas de mail ; configurer un fournisseur réel pour les flux email de production. |
| `INVOICE_ISSUER_*` | Identité émetteur des factures | Renseigner les identifiants légaux vérifiés ; ne pas inventer SIREN ou TVA. |

La liste exhaustive et les valeurs d'exemple sont dans [`.env.example`](../../../.env.example). Ce fichier est le catalogue versionné des variables ; les pages de référence expliquent leur comportement.

## Origine et secrets

- `SITE_URL` est la source de vérité pour l'origine publique. `BETTER_AUTH_URL` est un alias historique lu seulement si `SITE_URL` est absent.
- Ne pas commiter de fichiers `.env` contenant des valeurs réelles.
- Générer un secret différent par environnement. Ne pas réutiliser un secret de développement en production.
- Un changement de variable d'environnement doit être suivi d'un nouveau déploiement ou redémarrage selon la plateforme.

## Réseau et runtime

- Le serveur Node doit écouter sur l'interface et le port attendus par la plateforme.
- `HOST` et `PORT` ont des valeurs par défaut dans l'application ; Render et les autres plateformes peuvent imposer leurs propres conventions.
- `TRUSTED_PROXY_IPS` ne doit contenir que les proxys réellement maîtrisés. Ne pas copier l'allowlist Docker Compose vers un VPS ou inversement.
- `ASTRO_ADAPTER=vercel` sélectionne la cible Vercel au build ; sans cette variable, la cible Node standalone est utilisée.

## Fiches de référence détaillées

Chaque variable possède une fiche dédiée sous [Références de configuration](reference/README.md). Les fiches couvrent notamment `DATABASE_URL`, `SITE_URL`, `BETTER_AUTH_SECRET`, `ASTRO_ADAPTER`, `HOST`, `PORT`, `PGSSLMODE`, `UPLOADS_DIR` et les paramètres d'attente PostgreSQL.

## Source de vérité et contrôle

Avant une mise en production, comparer les variables configurées avec `.env.example`, les références individuelles et le code qui les lit. Une variable documentée mais non lue, ou une variable lue mais absente du catalogue, doit être traitée comme un défaut documentaire.