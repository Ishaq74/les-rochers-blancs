# Configuration runtime et de build

Cette page est la référence centrale des variables de configuration. Les parcours VPS, Render et Vercel indiquent uniquement les valeurs à renseigner pour leur cible et renvoient ici pour le comportement commun.

## Lire le catalogue

- [`.env.example`](../../.env.example) est le catalogue versionné des noms et des valeurs d'exemple. Les lignes commentées indiquent des options facultatives ou des exemples ; elles ne doivent pas être copiées aveuglément.
- Les secrets réels restent dans le gestionnaire de secrets de la plateforme ou dans un fichier local ignoré par Git. Ne jamais commiter un `.env` réel.
- Une variable peut être lue au build, au démarrage ou à l'exécution. Ces moments ne sont pas interchangeables.
- Une valeur d'exemple n'est pas une valeur de production validée. Les identifiants légaux doivent être confirmés par le propriétaire.

## Inventaire des noms déclarés dans `.env.example`

Le tableau d'inventaire ci-dessous est complété par le catalogue détaillé des autres variables plus bas. Les lignes commentées désignent des options ou exemples facultatifs ; elles ne sont pas nécessairement injectées à chaque démarrage.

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

## Autres variables de configuration présentes dans le catalogue

Le tableau ci-dessous complète les sections détaillées ci-dessus. Il reprend les noms déclarés ou commentés dans `.env.example` et les paramètres pris en charge par les runbooks. Les lignes commentées sont facultatives ou illustratives ; elles ne sont pas toutes nécessaires sur chaque plateforme.

| Variable | Domaine | Rôle et précaution |
|---|---|---|
| `ADMIN_EMAIL` | Bootstrap admin | Adresse du compte ciblé par le bootstrap administrateur ; contrôler qu'elle ne désigne pas déjà un compte ordinaire. |
| `ADMIN_NAME` | Bootstrap admin | Nom facultatif du nouveau compte administrateur. |
| `ADMIN_PASSWORD` | Secret bootstrap admin | Mot de passe temporaire du bootstrap ; le script accepte 12 à 128 caractères. Ne pas le stocker dans Git. |
| `ADMIN_PASSWORD_FILE` | Secret bootstrap admin | Chemin d'un fichier contenant le mot de passe ; le fichier doit être monté et lisible dans le conteneur ou processus. |
| `ALLOW_LEGACY_UPLOAD_FALLBACK` | Uploads | Opt-in permettant la lecture historique depuis `public/uploads` quand `UPLOADS_DIR` est défini. |
| `BREVO_API_KEY` | Email | Clé secrète API Brevo, utilisée seulement si `SMTP_PROVIDER=BREVO`. |
| `CONTACT_EMAIL` | Email | Adresse de destination des notifications de contact. |
| `INVOICE_DOCUMENTS_DIR` | Facturation et stockage | Répertoire durable des documents de facturation, distinct des uploads publics. |
| `INVOICE_ISSUER_ADDRESS` | Identité facturation | Adresse de l'émetteur ; confirmer avec le propriétaire. |
| `INVOICE_ISSUER_CITY` | Identité facturation | Ville de l'émetteur ; confirmer avec le propriétaire. |
| `INVOICE_ISSUER_COUNTRY` | Identité facturation | Code pays de l'émetteur ; exemple fourni `FR`. |
| `INVOICE_ISSUER_EMAIL` | Identité facturation | Email de l'émetteur utilisé par le pipeline de facturation. |
| `INVOICE_ISSUER_NAME` | Identité facturation | Nom légal/commercial de l'émetteur ; confirmer avant émission. |
| `INVOICE_ISSUER_POSTAL_CODE` | Identité facturation | Code postal de l'émetteur ; confirmer avec le propriétaire. |
| `INVOICE_ISSUER_SIREN` | Identité facturation | Identifiant légal ; reste absent/null tant qu'il n'est pas configuré et vérifié. |
| `INVOICE_ISSUER_VAT_ID` | Identité facturation | Identifiant TVA ; reste absent/null tant qu'il n'est pas configuré et vérifié. |
| `INVOICE_SCHEMAS_DIR` | Validation facture | Chemin facultatif vers les artefacts XSD/Schematron locaux pour validation officielle. |
| `NODE_ENV` | Runtime | Le Dockerfile fixe `production` dans l'image runtime. Dans un run local non Docker, la valeur par défaut est `development` ; ne pas écraser le réglage de l'image par inadvertance. |
| `POSTGRES_PASSWORD` | PostgreSQL Compose | Secret exigé par le service `db` local ; doit correspondre au mot de passe encodé dans `DATABASE_URL`. |
| `PUBLIC_ORIGIN` | SSR / authentification | Fallback facultatif pour le client auth quand `window` est indisponible ; `SITE_URL` reste l'origine canonique. |
| `RESEND_API_KEY` | Email | Clé secrète API Resend, utilisée seulement si `SMTP_PROVIDER=RESEND`. |
| `SAXON_CP` | Validation facture | Classpath facultatif pour Saxon HE, qui exécute le Schematron EN 16931. |
| `SMTP_FROM_EMAIL` | Email | Adresse expéditeur des emails transactionnels. |
| `SMTP_FROM_NAME` | Email | Nom affiché de l'expéditeur des emails transactionnels. |
| `SMTP_HOST` | Email SMTP | Hôte SMTP obligatoire quand `SMTP_PROVIDER=NODEMAILER`. |
| `SMTP_PASS` | Secret SMTP | Mot de passe SMTP ; secret à conserver dans le gestionnaire de secrets. |
| `SMTP_PORT` | Email SMTP | Port SMTP ; valeur illustrative par défaut 587 dans `.env.example`. |
| `SMTP_PROVIDER` | Email | Backend `NODEMAILER`, `RESEND`, `BREVO` ou `LOG`. `LOG` écrit une outbox locale et ne délivre aucun message. |
| `SMTP_SECURE` | Email SMTP | Indique TLS implicite pour SMTP ; `true` correspond typiquement au port 465, false au STARTTLS. |
| `SMTP_TEST_TO` | Email SMTP | Adresse destinataire d'un email de test SMTP. |
| `SMTP_USER` | Secret SMTP | Identifiant SMTP ; traiter comme secret selon le fournisseur. |
| `TRUSTED_PROXY_IPS` | Réseau et sécurité | Liste séparée par virgules d'IP de reverse proxies explicitement approuvés ; ne pas copier une valeur Compose vers un VPS sans vérifier le pair réel. |
| `VERAPDF_PATH` | Validation facture | Chemin absolu facultatif vers l'exécutable veraPDF pour la validation PDF/A. |

## Alias et variables de services

- `BETTER_AUTH_URL` est un alias historique déprécié, mentionné dans `.env.example` mais non proposé comme variable principale. Il n'est lu que lorsque `SITE_URL` est absent.
- `ADMIN_PASSWORD_FILE` est accepté par le bootstrap admin même si l'exemple de fichier montre surtout `ADMIN_PASSWORD`; le fichier doit être monté et lisible dans le processus.
- `APP_UPSTREAM` est consommée par le `Caddyfile` pour définir le serveur amont ; ce n'est pas une variable applicative de `.env.example`. Voir [VPS Node/systemd](../deployment/vps/node-systemd.md).
- Les noms et les exemples sont recensés dans `.env.example`. Cette table n'affirme pas que chaque clé est obligatoire sur chaque cible.


## Règles de propriété

Une variable possède une définition canonique ici ; les guides de plateforme ne font que préciser la valeur adaptée à leur environnement. Quand le code change le nom, le défaut, le moment de lecture ou la sémantique d'une variable, mettre à jour cette page et `.env.example` dans le même changement. La complétude finale du catalogue doit être contrôlée contre les lectures d'environnement du code, pas déduite des seules fiches historiques.
