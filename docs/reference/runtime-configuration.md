# Configuration runtime et de build

Cette page est la référence centrale des variables de configuration. Les parcours VPS, Render et Vercel indiquent uniquement les valeurs à renseigner pour leur cible et renvoient ici pour le comportement commun.

## Lire le catalogue

- [`.env.example`](../../.env.example) est le catalogue versionné des noms et des valeurs d'exemple. Les lignes commentées indiquent des options facultatives ou des exemples ; elles ne doivent pas être copiées aveuglément.
- Les secrets réels restent dans le gestionnaire de secrets de la plateforme ou dans un fichier local ignoré par Git. Ne jamais commiter un `.env` réel.
- Une variable peut être lue au build, au démarrage ou à l'exécution. Ces moments ne sont pas interchangeables.
- Une valeur d'exemple n'est pas une valeur de production validée. Les identifiants légaux doivent être confirmés par le propriétaire.

## Inventaire des noms déclarés dans `.env.example`

Le tableau recense les noms rencontrés dans le fichier d'exemple, y compris les options commentées. La colonne de catégorie facilite la navigation ; le fichier d'exemple et les sections détaillées restent la source de valeur et de comportement.

| Variable | Domaine |
|---|---|
| `DATABASE_URL` | PostgreSQL, connexion et TLS |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SITE_URL` | Authentification et origine publique |
| `NODE_ENV` | Mode de fonctionnement |
| `POSTGRES_PASSWORD` | PostgreSQL local Compose |
| `PGSSLMODE` | TLS PostgreSQL |
| `DB_WAIT_MAX_ATTEMPTS`, `DB_WAIT_DELAY_MS` | Attente de PostgreSQL |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PASSWORD_FILE`, `ADMIN_NAME` | Bootstrap administrateur |
| `UPLOADS_DIR`, `ALLOW_LEGACY_UPLOAD_FALLBACK` | Stockage des uploads |
| `HOST`, `PORT`, `TRUSTED_PROXY_IPS`, `PUBLIC_ORIGIN` | Runtime HTTP et proxy |
| `SMTP_PROVIDER`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, `CONTACT_EMAIL`, `SMTP_TEST_TO` | Identité et contrôle des emails |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Transport SMTP |
| `RESEND_API_KEY`, `BREVO_API_KEY` | Fournisseurs email API |
| `INVOICE_DOCUMENTS_DIR`, `INVOICE_SCHEMAS_DIR` | Stockage et validation des factures |
| `INVOICE_ISSUER_NAME`, `INVOICE_ISSUER_ADDRESS`, `INVOICE_ISSUER_CITY`, `INVOICE_ISSUER_POSTAL_CODE`, `INVOICE_ISSUER_COUNTRY`, `INVOICE_ISSUER_EMAIL`, `INVOICE_ISSUER_VAT_ID`, `INVOICE_ISSUER_SIREN` | Identité de l'émetteur |
| `ASTRO_ADAPTER` | Cible de build |
| `VERAPDF_PATH`, `SAXON_CP` | Outils de validation documentaire |

## ASTRO ADAPTER

```text
ASTRO_ADAPTER=vercel
```

Sélectionne l'adaptateur au moment du build. Sans valeur, le projet utilise `@astrojs/node` en mode `standalone`. Avec `vercel`, il utilise `@astrojs/vercel`. Cette variable ne configure pas le runtime.

## BETTER AUTH SECRET

```text
BETTER_AUTH_SECRET=<SECRET_ALEATOIRE_D_AU_MOINS_32_CARACTERES>
```

Clé des sessions better-auth. Elle doit contenir au moins 32 caractères aléatoires, être propre à chaque environnement et ne jamais être commitée. L'application la lit au runtime.

## DATABASE URL

```text
DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>:5432/<DBNAME>?sslmode=require
```

Chaîne de connexion PostgreSQL complète. En production managée, utiliser TLS explicitement, généralement avec `?sslmode=require`. Un `sslmode` explicite dans l'URL prime sur `PGSSLMODE`. La connexion est nécessaire au runtime ; ne jamais publier la valeur ni le mot de passe.

## DB WAIT DELAY MS

```text
DB_WAIT_DELAY_MS=2000
```

Délai en millisecondes entre deux tentatives de [`pnpm db:wait`](commands.md#pnpm-db-wait). La valeur doit être un entier non négatif ; sinon la commande échoue.

## DB WAIT MAX ATTEMPTS

```text
DB_WAIT_MAX_ATTEMPTS=30
```

Nombre maximal de tentatives de [`pnpm db:wait`](commands.md#pnpm-db-wait) avant échec. La valeur doit être un entier positif.

## HOST

```text
HOST=0.0.0.0
```

Adresse d'écoute du serveur Node standalone. `0.0.0.0` rend le service joignable depuis l'extérieur du conteneur ou de la machine. Le serveur compilé lit cette valeur au démarrage.

## POSTGRESQL SSL MODE

```text
PGSSLMODE=require
```

Repli TLS quand `DATABASE_URL` ne contient pas de `sslmode`. Les valeurs explicites admises sont `disable`, `require`, `verify-ca` et `verify-full`. Un `sslmode` dans l'URL gagne toujours. Sans valeur explicite, les hôtes loopback et l'hôte Compose `db` restent sans TLS ; les hôtes distants utilisent TLS en production. Toute autre valeur est rejetée.

## SERVER PORT

```text
PORT=4321
```

Port d'écoute du serveur Node standalone. Il doit correspondre au port attendu par le reverse proxy ou la plateforme. Le Dockerfile de ce dépôt configure `4321` ; sur Render, conserver cette valeur si l'image n'est pas modifiée.

## PUBLIC SITE URL

```text
SITE_URL=https://<ORIGINE_PUBLIQUE>
```

Origine publique canonique, utilisée notamment pour les URL publiques, les origines de confiance et le sitemap. Elle doit être absolue, sans identifiants ni chemin ; en production, elle doit être HTTPS (localhost excepté). `BETTER_AUTH_URL` n'est qu'un alias historique lu lorsque `SITE_URL` est absent. Les environnements Preview doivent recevoir leur propre origine lorsqu'ils ne doivent pas utiliser celle de production.

## UPLOADS DIRECTORY

```text
UPLOADS_DIR=/srv/les-rochers-blancs/uploads
```

Répertoire d'écriture des fichiers envoyés depuis l'administration. Sur un VPS, il doit être persistant et accessible en écriture au compte de service. Sur une plateforme serverless, le filesystem local n'est pas un stockage durable.

## Variables liées à une plateforme ou à un service

- `APP_UPSTREAM` est consommée par le `Caddyfile` pour définir le serveur amont ; ce n'est pas une variable applicative de `.env.example`. Voir [VPS Node/systemd](../deployment/vps/node-systemd.md).
- `TRUSTED_PROXY_IPS` ne doit contenir que les proxys réellement maîtrisés. Ne copiez pas automatiquement l'allowlist Compose sur un VPS.
- `INVOICE_DOCUMENTS_DIR` doit être traité comme un stockage durable distinct des uploads publics.
- `SMTP_PROVIDER=LOG` journalise sans délivrer. Les flux qui nécessitent un email doivent disposer d'un fournisseur réel et être testés.
- Les paramètres vendeur `INVOICE_ISSUER_*` sont des données de configuration à confirmer par le propriétaire ; les exemples ne constituent pas une validation légale ou fiscale.

## Règles de propriété

Une variable possède une définition canonique ici ; les guides de plateforme ne font que préciser la valeur adaptée à leur environnement. Quand le code change le nom, le défaut, le moment de lecture ou la sémantique d'une variable, mettre à jour cette page et `.env.example` dans le même changement. La complétude finale du catalogue doit être contrôlée contre les lectures d'environnement du code, pas déduite des seules fiches historiques.
