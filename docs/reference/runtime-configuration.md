# Configuration runtime et de build

Cette page est la référence centrale des variables de configuration. Les parcours VPS, Render et Vercel indiquent uniquement les valeurs à renseigner pour leur cible et renvoient ici pour le comportement commun. Les détails sont vérifiés contre les lectures du code et les fichiers de service, pas seulement contre les fiches historiques.

## Lire le catalogue

- [`.env.example`](../../.env.example) est le catalogue versionné des noms et des valeurs d'exemple. Les lignes commentées indiquent des options facultatives ou des exemples ; elles ne doivent pas être copiées aveuglément.
- Les secrets réels restent dans le gestionnaire de secrets de la plateforme ou dans un fichier local ignoré par Git. Ne jamais commiter un `.env` réel.
- Une variable peut être lue au build, au démarrage ou à l'exécution. Ces moments ne sont pas interchangeables.
- Une valeur d'exemple n'est pas une valeur de production validée. Les identifiants légaux doivent être confirmés par le propriétaire.

## Inventaire des variables et paramètres effectivement pris en charge

Le tableau suivant croise les 41 clés restantes de `.env.example` avec les lectures du code, les scripts de maintenance, le Dockerfile, Compose et Caddy. Il distingue la sensibilité, le moment de lecture, le caractère requis ou facultatif, le défaut réellement constaté, la source propriétaire et la cible d'hébergement. La présence dans `.env.example` ne signifie pas que chaque variable est requise partout.

| Variable | Sensibilité | Phase de lecture | Exigence / défaut observé | Source dans le dépôt | Portée |
|---|---|---|---|---|---|
| Variable | Sensibilité | Phase de lecture | Exigence / défaut observé | Source dans le dépôt | Portée |
|---|---|---|---|---|---|
| `ASTRO_ADAPTER` | Non secret | Build | Facultative ; absent = Node standalone, `vercel` = adaptateur Vercel. | [`astro.config.mjs`](../../astro.config.mjs) | Build Node ou Vercel ; ne configure pas le runtime. |
| `BETTER_AUTH_SECRET` | Secret | Runtime auth (également déclaré dans l'environnement Astro) | Requise ; au moins 32 caractères aléatoires. | [`src/auth/index.ts`](../../src/auth/index.ts), [`src/env.d.ts`](../../src/env.d.ts) | Toutes les cibles applicatives. |
| `DATABASE_URL` | Secret | Runtime, migrations et outils de maintenance | Requise ; chaîne PostgreSQL complète. TLS explicite recommandé sur base distante/managée. | [`src/db/index.ts`](../../src/db/index.ts), [`drizzle.config.ts`](../../drizzle.config.ts), [`scripts/db-wait.ts`](../../scripts/db-wait.ts) | Toutes les cibles ; l'exécution des migrations exige un contexte avec Drizzle. |
| `DB_WAIT_DELAY_MS` | Non secret | One-shot / démarrage | Facultative ; défaut `2000` ms. | [`scripts/db-wait.ts`](../../scripts/db-wait.ts) | Compose, CI et scripts de provisioning qui appellent `db:wait`. |
| `DB_WAIT_MAX_ATTEMPTS` | Non secret | One-shot / démarrage | Facultative ; défaut `30` tentatives. | [`scripts/db-wait.ts`](../../scripts/db-wait.ts) | Compose, CI et scripts de provisioning qui appellent `db:wait`. |
| `HOST` | Non secret | Runtime Node | Le Dockerfile fixe `0.0.0.0`. Sur un lancement hors image, vérifier le comportement de l'adaptateur Node. | [`Dockerfile`](../../Dockerfile), [`src/env.d.ts`](../../src/env.d.ts) | Node standalone, Docker et Render Docker ; pas une variable Vercel à transposer. |
| `PGSSLMODE` | Non secret, sécurité de connexion | Runtime DB | Facultative ; défaut calculé. Priorité : `sslmode` dans `DATABASE_URL`, puis `PGSSLMODE`, puis loopback/`db` sans TLS et hôte distant en production avec TLS. | [`src/core/deployment-config.ts`](../../src/core/deployment-config.ts) | Connexions PostgreSQL sur toutes les cibles. |
| `PORT` | Non secret | Runtime Node | Le Dockerfile fixe `4321` ; Render doit rester aligné sur ce port si l'image n'est pas modifiée. | [`Dockerfile`](../../Dockerfile), [référence Web Service Render](../deployment/render/reference/web-service.md) | Node standalone, Docker, Render Docker ; Vercel gère l'écoute via ses fonctions. |
| `SITE_URL` | Origine publique, non secret | Build/configuration et runtime | Requise ; URL absolue http(s), sans credentials ni chemin ; HTTPS en production sauf localhost. | [`src/core/deployment-config.ts`](../../src/core/deployment-config.ts), [`astro.config.mjs`](../../astro.config.mjs) | Toutes les cibles applicatives. |
| `UPLOADS_DIR` | Non secret, chemin de stockage | Runtime | Facultative ; défaut `storage/uploads`. Docker fixe `/app/storage/uploads`. | [`src/core/uploads.ts`](../../src/core/uploads.ts), [`Dockerfile`](../../Dockerfile) | VPS, Compose et Render avec volume/disque persistant ; non durable sur Vercel sans stockage objet intégré. |
| `ADMIN_EMAIL` | Donnée de compte, non secret | One-shot bootstrap | Facultative ; défaut `admin@lesrochersblancs.fr`. L'adresse doit être vérifiée avant exécution. | [`scripts/create-admin.ts`](../../scripts/create-admin.ts), [`docker-compose.yml`](../../docker-compose.yml) | Création initiale d'admin et commande manuelle. |
| `ADMIN_PASSWORD` | Secret | One-shot bootstrap | Requise pour le bootstrap ; 12 à 128 caractères. Peut aussi être fournie par fichier. | [`scripts/create-admin.ts`](../../scripts/create-admin.ts), [`docker-compose.yml`](../../docker-compose.yml) | Bootstrap initial uniquement ; ne pas conserver comme secret de service après usage. |
| `ADMIN_PASSWORD_FILE` | Secret / chemin de secret | One-shot bootstrap | Facultative ; chemin d'un fichier contenant le mot de passe, monté et lisible par le processus. | [`scripts/create-admin.ts`](../../scripts/create-admin.ts) | Bootstrap manuel ou conteneur avec secret file explicitement monté. |
| `ALLOW_LEGACY_UPLOAD_FALLBACK` | Non secret, option de compatibilité | Runtime | Facultative ; défaut faux. Seule la valeur `true` active la lecture historique dans `public/uploads`. | [`src/core/uploads.ts`](../../src/core/uploads.ts) | Cibles qui utilisent le stockage uploads applicatif. |
| `BREVO_API_KEY` | Secret | Runtime email | Requise seulement si `SMTP_PROVIDER=BREVO`. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | Toutes plateformes autorisant l'API HTTPS vers Brevo. |
| `CONTACT_EMAIL` | Adresse opérationnelle, non secret | Runtime email | Facultative ; sans valeur, le flux contact ne choisit pas de destinataire par cette variable. | [`src/modules/contact/actions/index.ts`](../../src/modules/contact/actions/index.ts) | Toutes cibles avec formulaire de contact. |
| `INVOICE_DOCUMENTS_DIR` | Non secret, chemin de stockage sensible | Runtime facturation | Facultative ; défaut `storage/invoices`. Docker Compose monte un volume dédié sur `/app/storage/invoices`. | [`src/modules/invoicing/emission/storage.ts`](../../src/modules/invoicing/emission/storage.ts), [`docker-compose.yml`](../../docker-compose.yml) | VPS, Compose et Render avec stockage persistant ; stockage objet à intégrer pour Vercel. |
| `INVOICE_ISSUER_ADDRESS` | Donnée métier, non secret | Runtime facturation | Facultative en code ; défaut `Le Semnoz`. À confirmer par le propriétaire. | [`src/modules/invoicing/emission/config.ts`](../../src/modules/invoicing/emission/config.ts) | Toutes cibles qui émettent des factures. |
| `INVOICE_ISSUER_CITY` | Donnée métier, non secret | Runtime facturation | Facultative en code ; défaut `Viuz-la-Chiesaz`. À confirmer par le propriétaire. | [`src/modules/invoicing/emission/config.ts`](../../src/modules/invoicing/emission/config.ts) | Toutes cibles qui émettent des factures. |
| `INVOICE_ISSUER_COUNTRY` | Donnée métier, non secret | Runtime facturation | Facultative en code ; défaut `FR`. | [`src/modules/invoicing/emission/config.ts`](../../src/modules/invoicing/emission/config.ts) | Toutes cibles qui émettent des factures. |
| `INVOICE_ISSUER_EMAIL` | Donnée métier, non secret | Runtime facturation | Facultative en code ; défaut absent (`null`). À confirmer. | [`src/modules/invoicing/emission/config.ts`](../../src/modules/invoicing/emission/config.ts) | Toutes cibles qui émettent des factures. |
| `INVOICE_ISSUER_NAME` | Donnée métier, non secret | Runtime facturation | Facultative en code ; défaut `Les Rochers Blancs`. À confirmer comme identité d'émetteur. | [`src/modules/invoicing/emission/config.ts`](../../src/modules/invoicing/emission/config.ts) | Toutes cibles qui émettent des factures. |
| `INVOICE_ISSUER_POSTAL_CODE` | Donnée métier, non secret | Runtime facturation | Facultative en code ; défaut `74540`. À confirmer. | [`src/modules/invoicing/emission/config.ts`](../../src/modules/invoicing/emission/config.ts) | Toutes cibles qui émettent des factures. |
| `INVOICE_ISSUER_SIREN` | Identifiant légal, non secret | Runtime facturation | Aucun défaut ; devient absent (`null`) si non configuré. À confirmer avant émission EN 16931. | [`src/modules/invoicing/emission/config.ts`](../../src/modules/invoicing/emission/config.ts) | Toutes cibles qui émettent des factures. |
| `INVOICE_ISSUER_VAT_ID` | Identifiant fiscal, non secret | Runtime facturation | Aucun défaut ; devient absent (`null`) si non configuré. À confirmer avant émission EN 16931. | [`src/modules/invoicing/emission/config.ts`](../../src/modules/invoicing/emission/config.ts) | Toutes cibles qui émettent des factures. |
| `INVOICE_SCHEMAS_DIR` | Non secret, chemin local | Runtime validation facture | Facultative ; défaut `src/modules/invoicing/emission/schemas`. | [`src/modules/invoicing/emission/official-validation.ts`](../../src/modules/invoicing/emission/official-validation.ts) | Environnements qui lancent la validation officielle. |
| `NODE_ENV` | Non secret | Runtime (et outils qui branchent sur l'environnement) | En local, normalement `development`; l'image Docker runtime force `production`. Ne pas écraser le réglage de l'image sans raison. | [`src/core/deployment-config.ts`](../../src/core/deployment-config.ts), [`src/core/intake-policy.ts`](../../src/core/intake-policy.ts), [`Dockerfile`](../../Dockerfile) | Toutes cibles Node et conteneurisées. |
| `PGSSLMODE` | Non secret, sécurité de connexion | Runtime DB | Facultative ; défaut calculé selon URL, hôte et `NODE_ENV`. | [`src/core/deployment-config.ts`](../../src/core/deployment-config.ts) | PostgreSQL sur toutes les cibles. |
| `POSTGRES_PASSWORD` | Secret | Initialisation PostgreSQL Compose | Requise par le service local `db` ; doit correspondre au mot de passe utilisé dans `DATABASE_URL`. | [`docker-compose.yml`](../../docker-compose.yml) | PostgreSQL local Compose uniquement ; ne définit pas le mot de passe d'une base managée. |
| `PUBLIC_ORIGIN` | Origine de fallback, non secret | Runtime SSR du client auth | Facultative ; défaut `http://localhost:4321` si la fenêtre navigateur n'est pas disponible. | [`src/auth/client.ts`](../../src/auth/client.ts) | SSR lorsque le client auth est construit sans `window`. |
| `RESEND_API_KEY` | Secret | Runtime email | Requise seulement si `SMTP_PROVIDER=RESEND`. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | Toutes plateformes autorisant l'API HTTPS vers Resend. |
| `SAXON_CP` | Non secret, classpath local | Runtime validation facture | Facultative ; sans classpath, la validation Schematron ne dispose pas de Saxon via cette option. | [`src/modules/invoicing/emission/official-validation.ts`](../../src/modules/invoicing/emission/official-validation.ts) | Environnements où Saxon HE et ses dépendances sont installés. |
| `SMTP_FROM_EMAIL` | Adresse publique, non secret | Runtime email | Facultative ; défaut `noreply@lesrochersblancs.fr`. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | Toutes cibles qui envoient des emails. |
| `SMTP_FROM_NAME` | Nom public, non secret | Runtime email | Facultative ; défaut `Les Rochers Blancs`. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | Toutes cibles qui envoient des emails. |
| `SMTP_HOST` | Hôte fournisseur, non secret | Runtime email | Obligatoire seulement pour `SMTP_PROVIDER=NODEMAILER`. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | VPS/Compose et plateformes autorisant la sortie SMTP ; ports soumis aux règles de l'hébergeur. |
| `SMTP_PASS` | Secret | Runtime email | Facultatif selon le relais SMTP ; ne jamais commiter. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | Fournisseur SMTP qui exige une authentification par mot de passe. |
| `SMTP_PORT` | Non secret | Runtime email | Facultative ; défaut `587`. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | Fournisseur SMTP ; vérifier les ports autorisés par l'hébergeur. |
| `SMTP_PROVIDER` | Non secret | Runtime email | Facultative ; absent/invalide = `LOG`. En production, les flux qui envoient du courrier doivent disposer d'un fournisseur réel. | [`src/smtp/env.ts`](../../src/smtp/env.ts), [politique de vérification email](../../src/auth/verification-policy.ts) | Toutes cibles applicatives ; les limites SMTP dépendent de la plateforme. |
| `SMTP_SECURE` | Non secret | Runtime email | Facultative ; défaut faux. `true` active le TLS implicite. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | Fournisseur SMTP qui utilise TLS implicite (souvent port 465). |
| `SMTP_TEST_TO` | Adresse de test, non secret | One-shot / diagnostic | Facultative ; défaut à l'adresse expéditeur utilisée par `smtp:check`. | [`src/smtp/commands/smtp.check.ts`](../../src/smtp/commands/smtp.check.ts) | Diagnostic email uniquement ; peut envoyer un vrai message. |
| `SMTP_USER` | Identifiant de connexion, sensible | Runtime email | Facultative selon le relais SMTP ; traiter comme credential. | [`src/smtp/env.ts`](../../src/smtp/env.ts) | Fournisseur SMTP qui exige une authentification. |
| `TRUSTED_PROXY_IPS` | Non secret, configuration de sécurité | Runtime réseau | Facultative ; aucune allowlist générique par défaut. Ne déclarer que les IP des proxys réellement maîtrisés. | [`src/core/intake-policy.ts`](../../src/core/intake-policy.ts), [`docker-compose.yml`](../../docker-compose.yml) | VPS Node générique derrière proxy ; Compose fixe l'IP Caddy ; Render/Vercel utilisent le mécanisme de plateforme. |
| `VERAPDF_PATH` | Non secret, chemin local | Runtime validation facture | Facultative ; chemin absolu vers l'exécutable veraPDF lorsqu'il est installé. | [`src/modules/invoicing/emission/official-validation.ts`](../../src/modules/invoicing/emission/official-validation.ts) | Environnements qui lancent la validation PDF/A. |
| `BETTER_AUTH_URL` | Origine publique, non secret | Compatibilité runtime/build | Alias historique déprécié, lu uniquement lorsque `SITE_URL` est absent. | [`src/core/deployment-config.ts`](../../src/core/deployment-config.ts) | Compatibilité d'anciennes configurations ; utiliser `SITE_URL`. |
| `APP_UPSTREAM` | Non secret | Runtime Caddy | Non défini par l'application ; défaut `app:4321` dans le Caddyfile. | [`Caddyfile`](../../Caddyfile) | Caddy/VPS/Compose uniquement. |

### Anomalie de catalogue relevée

`ADMIN_NAME` figurait précédemment en commentaire dans `.env.example`, mais `scripts/create-admin.ts` ne lit pas cette variable : le nom du nouveau compte provient actuellement de l'argument positionnel `argv[4]` ou retombe sur `Administrateur`. Cette fausse clé a été retirée de `.env.example`. Ne pas la réintroduire sans modifier le script applicatif dans un chantier séparé.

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

Une variable possède une définition canonique ici ; les guides de plateforme ne font que préciser la valeur adaptée à leur environnement. Quand le code change le nom, le défaut, le moment de lecture ou la sémantique d'une variable, mettre à jour cette page et `.env.example` dans le même changement. Cette matrice a été croisée avec les lectures d'environnement identifiées dans le code, les scripts DB/admin, le pipeline SMTP/facturation, le Dockerfile, Compose et le Caddyfile. Les variables de test propres à la CI/QA ne sont pas toutes des options de déploiement et restent hors de ce catalogue opérationnel.
