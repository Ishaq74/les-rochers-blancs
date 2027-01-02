> **Archive historique — 29 décembre 2026.** Copie exacte du contenu de `README.md` sur `main` au commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`. Ce document conserve les informations de l'ancienne version, mais ne constitue pas un guide courant. Pour les instructions actuelles, revenir à l'index de [documentation](../README.md) et aux [parcours de déploiement](../deployment/README.md).

---

# Les Rochers Blancs — Hôtel & Restaurant

Site web + back-office du **Les Rochers Blancs**, hôtel-restaurant au sommet du Semnoz (Haute-Savoie).

## Stack technique

| Couche | Technologie |
| --- | --- |
| Framework | Astro 7.5.2 (SSR ; `@astrojs/node` standalone par défaut ou `@astrojs/vercel` via `ASTRO_ADAPTER`) |
| Styles | Tailwind CSS 4.3.5 (config CSS-first) + Starwind UI |
| Auth | better-auth 1.7.30 |
| Base de données | PostgreSQL 17 via Drizzle ORM 0.45 |
| Conteneurs | Docker + docker-compose (Compose v2 recommandé) |
| i18n | 4 langues : FR, EN, AR (RTL), ZH |

## Prérequis

- Node.js 24.24.0 (plage acceptée : >=22.23.4 <25) (24.24.0 recommandé et utilisé par la CI/Docker)
- pnpm 12.29.0
- PostgreSQL 17 (ou Docker avec Compose v2)

## Cibles de build

Un seul dépôt produit deux artefacts SSR ; le choix se fait au moment du build via `ASTRO_ADAPTER` ([astro.config.mjs](astro.config.mjs)) :

| Cible | Sélection | Usage |
| --- | --- | --- |
| Node standalone | défaut (variable absente) | Image Docker / Render et smoke test de production |
| Vercel | `ASTRO_ADAPTER=vercel` | Second build vérifié en CI |

Astro 6 n'est plus pris en charge. Node.js 24.24.0 est la version de référence de la CI et des images Docker ; Node 22 reste accepté à partir de 22.23.4, conformément à la plage `>=22.23.4 <25` déclarée dans `package.json`.

Les commandes exactes utilisées pour vérifier chaque cible sont dans [Vérification](docs/deployment/verification.md#cibles-de-build). La reconstruction de l'environnement Render est décrite dans le [guide de A à Z](docs/deployment/RENDER-DE-A-Z.md) ; les faits et les choix de déploiement vivent dans [docs/operations/index.md](docs/operations/index.md) et [docs/research/reference-repos-astro.md](docs/research/reference-repos-astro.md).

## Démarrage local (sans Docker)

```bash
# 1. Cloner et installer les dépendances
pnpm install

# 2. Copier et remplir les variables d'environnement
cp .env.example .env
# Éditez .env — voir section Variables d'environnement

# 3. Appliquer les migrations
pnpm db:baseline   # sans effet sur une base neuve ; voir plus bas
pnpm db:migrate

# 4. Créer le compte administrateur (première fois uniquement)
#    ADMIN_PASSWORD (>= 12 caractères) doit être présent dans .env
pnpm seed:admin

# 5. (Optionnel) Peupler la base avec des données de démonstration
pnpm db:seed

# 6. Lancer le serveur de développement
pnpm dev
```

L'app est accessible sur `http://localhost:4321`.  
L'interface admin est sur `http://localhost:4321/admin`.

`pnpm db:baseline` ne sert qu'à initialiser le journal Drizzle sur une base **déjà existante** dont le schéma public contient toutes les tables attendues mais dont `drizzle.__drizzle_migrations` est vide. Sur une base neuve il ne fait rien et `pnpm db:migrate` applique normalement toutes les migrations. Il refuse de baseliner un schéma partiel ou étranger ; voir la section « Sécurité des migrations ».

## Démarrage avec Docker (base Postgres embarquée par défaut)

Le service `db` n'a **aucun profil** : la PostgreSQL 17 locale démarre avec `docker compose up`. C'est le mode de développement par défaut.

```bash
# 1. Créer et remplir .env à la racine
cp .env.example .env
#   POSTGRES_PASSWORD=<votre mot de passe local>
#   DATABASE_URL=postgresql://postgres:<POSTGRES_PASSWORD>@db:5432/rochers_blancs?sslmode=disable
#   BETTER_AUTH_SECRET, SITE_URL obligatoires
#   ADMIN_PASSWORD facultatif : uniquement pour le bootstrap admin initial

# 2. Construire et démarrer la stack
docker compose up -d --build

# 3. Vérifier les étapes one-shot
docker compose logs migrate
docker compose logs seed-admin
```

Séquence déterministe au démarrage :

1. `db` devient `healthy` ;
2. `migrate` (`pnpm db:wait && pnpm db:baseline && pnpm db:migrate`) se termine avec un code 0 ;
3. `app` démarre seulement après `migrate` (`condition: service_completed_successfully`) ;
4. `seed-admin` s'exécute après `app` **uniquement si** `ADMIN_PASSWORD` est défini dans `.env` **et** qu'aucun compte admin n'existe encore ; il ne réinitialise jamais un mot de passe existant ;
5. `proxy` (Caddy) démarre lorsque `app` est `healthy`.

Aucun mot de passe n'est codé en dur dans `docker-compose.yml` : `ADMIN_PASSWORD` et `POSTGRES_PASSWORD` viennent exclusivement de `.env`. Ne commitez jamais `.env`.

Le réseau Compose attribue `172.30.14.10` à Caddy et configure automatiquement cette IP dans `TRUSTED_PROXY_IPS` pour l'application. Les uploads et les factures sont conservés dans les volumes `uploads_data` et `invoices_data`.

Pour forcer la mise à jour du mot de passe admin (par exemple après rotation) :

```bash
# ADMIN_PASSWORD est défini dans .env ; la commande contourne le garde "si déjà présent"
docker compose run --rm seed-admin pnpm seed:admin
```

## Déploiement avec base managée (production)

La documentation détaillée de cette section (base, déploiement, maintenance et corrections après mise en ligne) se trouve dans [docs/operations/index.md](docs/operations/index.md). Pour reconstruire l'environnement Render depuis zéro, suis **un seul guide** : [docs/deployment/RENDER-DE-A-Z.md](docs/deployment/RENDER-DE-A-Z.md). Les faits cités sont dans [docs/onrender/README.md](docs/onrender/README.md) ; l'assistant interactif est `bash scripts/onrender-from-zero.sh` (skill `/onrender-from-zero`).

1. Dans `.env`, remplacer `DATABASE_URL` par l'URL de la base managée avec TLS explicite :

   ```text
   DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>:5432/<DBNAME>?sslmode=require
   ```

2. `SITE_URL` doit être l'origine publique unique en `https` (Caddy l'utilise directement ; auth, CSP, canonical et sitemap en dérivent). `BETTER_AUTH_SECRET` doit faire au moins 32 caractères aléatoires. L'image Docker `runtime` fixe `NODE_ENV=production` (voir `Dockerfile`) : ne le désactivez pas en production.
3. Configurer un provider SMTP **réel** (voir plus bas) : sans lui, aucun email transactionnel n'est délivré en production.
4. Désactiver le conteneur Postgres embarqué avec un fichier de surcharge local (non commité) :

   ```yaml
   # docker-compose.prod.yml
   services:
     db: !reset null
     backup: !reset null          # service optionnel, profil "backup"
     migrate:
       depends_on:
         db: !reset null
     app:
       depends_on:
         db: !reset null
     seed-admin:
       depends_on:
         db: !reset null
   ```

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   ```

   Cette surcharge ne retire que la dépendance au conteneur local : `app` reste bien gated sur `migrate` (`service_completed_successfully`) et `seed-admin` sur `app` et `migrate`. `migrate` garde son `pnpm db:wait`, qui absorbe le délai de disponibilité de la base managée. La directive `!reset` demande Docker Compose >= 2.24. Avec une version plus ancienne, laissez simplement le service `db` tourner à vide (il n'est pas utilisé dès lors que `DATABASE_URL` pointe ailleurs) ou retirez manuellement le service et ses `depends_on`. Il n'existe aucun profil `local-db` : le service `db` est toujours démarré par défaut, sauf surcharge ci-dessus.

### TLS de la base : `NODE_ENV` et `sslmode`

La résolution est centralisée dans `src/core/deployment-config.ts` (`resolveSsl`). L'explicite gagne toujours :

| Source | Résultat |
| --- | --- |
| `sslmode=disable` dans `DATABASE_URL` | TLS toujours désactivé |
| `sslmode=require\|verify-ca\|verify-full` dans `DATABASE_URL` | TLS toujours activé |
| `PGSSLMODE` (si `sslmode` absent de l'URL) | `disable` → désactivé ; `require\|verify-ca\|verify-full` → activé |
| aucun explicite, hôte `db`, `localhost`, `127.0.0.1` ou `::1` | TLS désactivé, **même en production** |
| aucun explicite, tout autre hôte | TLS activé si `NODE_ENV=production`, sinon désactivé |

Le `sslmode` de l'URL prime sur `PGSSLMODE` (convention libpq). Toute autre valeur est rejetée au démarrage. Un run « production-like » local contre `localhost` fonctionne donc sans surcharge de `sslmode`. En production avec base managée, utilisez toujours `?sslmode=require` explicitement : `NODE_ENV` seul ne doit pas être votre seul garde-fou. `NODE_ENV=production` impose aussi un `SITE_URL` en `https` (sauf `localhost`), limite les origines de confiance au `SITE_URL` et fait passer les compteurs de rate limiting en PostgreSQL au lieu de la mémoire.

### Email en production

`SMTP_PROVIDER` accepte `NODEMAILER`, `RESEND`, `BREVO` ou `LOG`. Sans valeur (ou avec une valeur inconnue), le mode `LOG` est utilisé : les emails sont seulement écrits dans `logs/email-outbox-*.jsonl` et ne sont pas délivrés.

L'application **démarre toujours** sans SMTP : les pages publiques et `/api/health` répondent normalement. En production, la vérification d'email reste **obligatoire** et aucun utilisateur ne peut finaliser son inscription sans email vérifié. En revanche, tout flux qui doit délivrer un email — email de vérification à l'inscription, renvoi de vérification, réinitialisation de mot de passe, suppression de compte, notification de contact et envoi de facture — **échoue explicitement** si aucun provider réel n'est configuré. Ainsi, en production, aucun email contenant un jeton n'est jamais journalisé silencieusement dans le mode `LOG`. **En production, configurez un provider réel** (`SMTP_PROVIDER=NODEMAILER` avec `SMTP_HOST`, ou `RESEND` avec `RESEND_API_KEY`, ou `BREVO` avec `BREVO_API_KEY`) avant d'autoriser inscriptions et réinitialisations. Vérifiez avec `pnpm smtp:check` : cette commande envoie réellement un email de test à `SMTP_TEST_TO` (ou le journalise seulement en mode `LOG`).

L'image Docker `runtime` expose l'application sur le port 4321 ; avec Docker Compose ou sur un VPS configuré pour Caddy, le `Caddyfile` gère le TLS public à partir de `SITE_URL` sur les ports 80/443. L'image est séparée en deux cibles : `runtime` (application SSR minimale) et `migrate` (scripts Drizzle/seed). L'application n'embarque pas l'outillage de migration dans son conteneur de prod.

**Build Docker / Render :** `.dockerignore` exclut `.env` et `.env.*` (donc `.env.render`), ce qui est normal : ces fichiers ne doivent jamais entrer dans l'image. Le build n'a besoin d'aucune origine publique : `astro.config.mjs` charge la configuration même sans `SITE_URL`/`BETTER_AUTH_URL`, et comme toutes les pages sont SSR, `getDeploymentConfig()` relit l'origine **au runtime** depuis les variables Render (`.env.render`). Aucune URL n'est écrite en dur dans le `Dockerfile`. De même, sans `DATABASE_URL` au build, la résolution TLS est différée ; la couche base de données l'exige au runtime. Fournissez bien `DATABASE_URL` (avec `?sslmode=require` pour une base distante) au conteneur `runtime`.

**Télémétrie désactivée :** `astro.config.mjs` porte `telemetry: false`, `devToolbar.enabled: false`, et les stages `build` et `runtime` du `Dockerfile` ainsi que la CI posent `ASTRO_TELEMETRY_DISABLED=1` et `npm_config_update_notifier=false`. `.npmrc` contient aussi `update-notifier=false`, ce qui supprime la bannière « Update available! » de pnpm. Le paquet `@opentelemetry/api` est conservé malgré son nom : c'est un peer de Astro, Drizzle et Better Auth, pas un module d'envoi de télémétrie ; le retirer ne ferait que casser la résolution des dépendances.

### Cache de fraîcheur (process-local)

`src/core/freshness.ts` expose une `FreshnessPolicy` : `freshness` est un `Map` **en mémoire, local au processus**, avec un TTL de **60 s** (`ttlMs = 60_000`). Les lectures mettent en cache la valeur renvoyée par le loader ; une écriture admin appelle `declareChange(scope)` (`theme`, `site`, `cms`, `sections` ou `all`), ce qui incrémente une génération et force un rechargement à la prochaine lecture — mais **uniquement dans le processus courant**. `freshnessFor(database, defaultDatabase)` donne à chaque base injectée (tests) sa propre policy via un `WeakMap`, pour qu'un test ne lise jamais une valeur mise en cache pour une autre base ; la production utilise la policy partagée `freshness`.

**Implication en production** : avec plusieurs replicas Node ou des instances serverless, une écriture admin n'invalide que l'instance qui l'a reçue ; les autres peuvent continuer à servir du contenu CMS/theme/site périmé jusqu'à **60 s**. Avec un seul processus longue durée, ce n'est pas un problème. Avant de scaler : rester à **un seul replica**, **accepter jusqu'à 60 s de fraîcheur**, ou **remplacer ce seam par un bus d'invalidation partagé** (Redis/pub-sub, etc.) pour propager `declareChange()` à toutes les instances.

À ne pas confondre avec la fraîcheur HTTP : `cacheDecisionFor()` / `cacheControlFor()` choisissent l'en-tête `Cache-Control` — `immutable` (`public, max-age=31536000, immutable`) pour les assets de build (`/_astro/*`, `/images/*`, `/videos/*`, `favicon.ico`, `icon-*.png`), `revalidate` (`no-cache, must-revalidate`) pour le HTML et le dynamique, `no-store` (`private, no-store`) pour les réponses privées (admin/API) et les erreurs (`status >= 400`).

### Validation Caddy en production (Docker Compose / VPS)

Astro sert lui-même `/_astro/*` (avec cache immutable), mais les autres fichiers statiques sont servis par l'adaptateur Node **hors middleware**. Sur la cible **Docker Compose / VPS**, c'est donc **Caddy** (`Caddyfile`) qui applique le cache immutable et les cinq headers de sécurité — CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` et HSTS (`Strict-Transport-Security`) ; `Permissions-Policy` est également posé — à ces réponses, ainsi que `private, no-store` sur tout le reste (HTML, admin, API). `scripts/prod-smoke.mjs` ne vérifie que le texte du `Caddyfile` : il ne valide pas le reverse proxy réel.

**Vérification obligatoire avant la mise en ligne, sur l'hôte cible :**

```bash
export SITE_URL=https://<DOMAINE_PUBLIC>
caddy validate --config Caddyfile
curl -I "$SITE_URL/_astro/<asset>"   # headers de sécurité + Cache-Control immutable
curl -I "$SITE_URL/images/<asset>"   # idem (asset servi hors middleware)
curl -I "$SITE_URL/fr/"              # headers présents, HTML non mis en cache (no-store)
```

Le `Caddyfile` a été validé localement avec `caddy 2.11.9` (`caddy validate --config Caddyfile` → `Valid configuration`) et formaté avec `caddy fmt --overwrite`. La CI télécharge le même binaire officiel, vérifie son checksum, puis exécute `validate` et `fmt --diff` à chaque push. Le binaire n'était pas installé sur la machine de développement : il a été téléchargé depuis la release officielle `caddyserver/caddy` dans un répertoire temporaire. Cette validation prouve la syntaxe ; elle ne remplace pas le contrôle `curl -I` sur l'hôte de déploiement, qui reste à faire.

## Variables d'environnement

### Obligatoires

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | URL PostgreSQL complète. Locale : `postgresql://postgres:<POSTGRES_PASSWORD>@db:5432/rochers_blancs?sslmode=disable` ; managée : `...?sslmode=require`. Le `sslmode` de l'URL prime sur `PGSSLMODE`. |
| `BETTER_AUTH_SECRET` | Secret de session, ≥ 32 caractères aléatoires |
| `SITE_URL` | Origine publique unique : auth, CSP, sitemap, canonical et Caddy (ex. `https://lesrochersblancs.fr`) |

### Base, bootstrap et runtime

| Variable | Description |
| --- | --- |
| `BETTER_AUTH_URL` | Alias déprécié, lu uniquement si `SITE_URL` est absent |
| `PGSSLMODE` | Repli TLS si `DATABASE_URL` n'a pas de `sslmode` : `disable` ou `require`/`verify-ca`/`verify-full`. Sans valeur explicite, loopback = désactivé, distant = activé seulement en production |
| `NODE_ENV` | `production` est fixé par l'image Docker `runtime` ; pilote le TLS implicite des hôtes distants, l'HTTPS de `SITE_URL`, les origines de confiance et le store de rate limiting |
| `POSTGRES_PASSWORD` | Mot de passe de la PostgreSQL embarquée (obligatoire pour le service `db` par défaut) |
| `DB_WAIT_MAX_ATTEMPTS` | Nombre maximal de tentatives avant échec du service `migrate` (défaut `30`) |
| `DB_WAIT_DELAY_MS` | Délai entre deux tentatives de connexion DB (défaut `2000`) |
| `ADMIN_EMAIL` | Email du compte admin créé au bootstrap (défaut `admin@lesrochersblancs.fr`) |
| `ADMIN_PASSWORD` | Mot de passe admin, ≥ 12 caractères ; uniquement source du bootstrap `seed-admin`, jamais codé en dur |
| `ADMIN_NAME` | Nom affiché du compte admin (défaut `Administrateur`) |
| `ADMIN_PASSWORD_FILE` | Chemin d'un fichier mot de passe, alternative à `ADMIN_PASSWORD` (à monter manuellement dans le conteneur) |
| `HOST` / `PORT` | Interface et port d'écoute (défaut `0.0.0.0` / `4321`) |
| `UPLOADS_DIR` | Dossier de stockage des uploads (défaut `storage/uploads` ; `/app/storage/uploads` dans l'image) |
| `ALLOW_LEGACY_UPLOAD_FALLBACK` | Autorise temporairement la lecture depuis `public/uploads` même si `UPLOADS_DIR` est configuré |
| `PUBLIC_ORIGIN` | Repli SSR optionnel pour l'URL de base du client d'auth ; `SITE_URL` reste l'origine autoritaire |
| `TRUSTED_PROXY_IPS` | IPs des reverse proxies de confiance, obligatoires sur un hôte Node générique en production. Compose fixe `172.30.14.10` pour Caddy ; Render et Vercel utilisent automatiquement l'adresse client assainie par leur plateforme |

### Email transactionnel

| Variable | Description |
| --- | --- |
| `SMTP_PROVIDER` | `NODEMAILER`, `RESEND`, `BREVO` ou `LOG` (défaut `LOG`, journal local, **aucune délivrance**). En production, l'app démarre mais les flux dépendant d'un email échouent tant qu'un provider réel n'est pas configuré |
| `SMTP_FROM_EMAIL` / `SMTP_FROM_NAME` | Expéditeur (défauts `noreply@lesrochersblancs.fr` / `Les Rochers Blancs`) |
| `CONTACT_EMAIL` | Destinataire du formulaire de contact |
| `SMTP_TEST_TO` | Destinataire utilisé par `pnpm smtp:check` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | Relais Nodemailer ; `SMTP_HOST` obligatoire pour `NODEMAILER`, port défaut `587`, `SMTP_SECURE=true` pour TLS implicite (465) |
| `SMTP_USER` / `SMTP_PASS` | Identifiants du relais Nodemailer |
| `RESEND_API_KEY` | Clé API, obligatoire si `SMTP_PROVIDER=RESEND` |
| `BREVO_API_KEY` | Clé API, obligatoire si `SMTP_PROVIDER=BREVO` |

### Facturation

| Variable | Description |
| --- | --- |
| `INVOICE_DOCUMENTS_DIR` | Stockage des PDF Factur-X hors de `public/` (défaut `storage/invoices` ; `/app/storage/invoices` et volume `invoices_data` dans Compose). Un disque persistant est requis en production |
| `INVOICE_SCHEMAS_DIR` | Répertoire des artefacts XSD/Schematron (défaut `src/modules/invoicing/emission/schemas`) |
| `VERAPDF_PATH` | Chemin vers l'exécutable VeraPDF pour la validation PDF/A (optionnel) |
| `SAXON_CP` | Classpath Saxon HE et xmlresolver pour la validation officielle du Schematron EN 16931 (optionnel, séparateur `:` sur Linux/macOS et `;` sur Windows) |
| `INVOICE_ISSUER_EMAIL` | Email de l'émetteur utilisé par le pipeline d'émission |
| `INVOICE_ISSUER_NAME`, `INVOICE_ISSUER_ADDRESS`, `INVOICE_ISSUER_CITY`, `INVOICE_ISSUER_POSTAL_CODE`, `INVOICE_ISSUER_COUNTRY` | Identité légale de l'émetteur (valeurs par défaut raisonnables) |
| `INVOICE_ISSUER_VAT_ID`, `INVOICE_ISSUER_SIREN` | Identifiants légaux, laissés vides tant qu'ils ne sont pas configurés — l'app ne les invente pas |

## Commandes utiles

```bash
pnpm dev           # Serveur de développement
pnpm build         # Build production (Node standalone ; ASTRO_ADAPTER=vercel pour Vercel)
pnpm start         # Démarrer le build de production

pnpm db:check      # Vérifier la connexion et le schéma
pnpm db:wait       # Attendre la disponibilité de la base (utilisé par migrate)
pnpm db:baseline   # Baseline Drizzle pour une base existante déjà initialisée
pnpm db:generate   # Générer une migration à partir du schéma
pnpm db:migrate    # Appliquer les migrations en attente
pnpm db:studio     # Ouvrir Drizzle Studio (interface DB)
pnpm db:seed       # Insérer des données de démonstration
pnpm seed:admin    # Créer/mettre à jour le compte administrateur
pnpm smtp:check    # Valider le provider et envoyer un email réel à SMTP_TEST_TO
pnpm check         # Typecheck, i18n, contraste, contrats de module et tests
```

## Sécurité des migrations

`pnpm db:baseline` ne marque toutes les migrations comme appliquées que si le schéma `public` contient **toutes les tables créées par les migrations du journal**. Si une table manque, il échoue sans rien écrire dans `drizzle.__drizzle_migrations` : baseliner un schéma partiel ferait sauter des migrations et laisserait la base cassée. Sur une base neuve (aucune table), il ne fait rien et `pnpm db:migrate` applique tout normalement. Les migrations sont exécutées avant le démarrage de l'application, et `app` ne démarre que si `migrate` s'est terminé avec succès.

## Structure des fichiers clés

```text
src/
  actions/index.ts        — Registre des server actions (admin + public)
  auth/index.ts           — Configuration better-auth
  core/settings.ts        — Cache des settings/CMS (TTL 60s)
  core/uploads.ts         — Résolution du stockage des uploads et fallback legacy
  core/i18n.ts            — Fonction t() avec dot-notation, 4 locales
  core/deployment-config.ts — Origine publique, origines de confiance et TLS DB
  db/schema.ts            — Schéma Drizzle ORM
  db/index.ts             — Connexion DB (pool 10 connexions, SSL dérivé de DATABASE_URL)
  middleware.ts           — Auth, CSRF, rate limiting, headers sécurité
  smtp/                   — Providers email et outbox locale
  modules/<domaine>/      — Modules de domaine (loaders, actions, composants, i18n)
  pages/
    [lang]/               — Pages publiques (SSR, prerender=false)
    admin/                — Back-office (protégé, SSR)
    api/health.ts         — Healthcheck Docker (GET /api/health)
    uploads/[...path].ts  — Serving runtime des fichiers uploadés
drizzle/                  — Fichiers de migration SQL
storage/uploads/          — Fichiers uploadés runtime (gitignored, volume Docker)
```

L'ancien dossier `src/lib/` n'existe plus : `settings.ts`, `uploads.ts` et `i18n.ts` vivent désormais dans `src/core/`. Voir `docs/architecture/target-structure.md`.

## Santé et monitoring

Le endpoint `GET /api/health` répond :

- `200 {"status":"ok"}` si la DB est joignable
- `503 {"status":"error"}` si la DB est inaccessible

Utilisé par le `HEALTHCHECK` Docker et docker-compose `depends_on`.

## Sécurité

- **CSRF** : vérification Origin/Referer sur toutes les mutations
- **Rate limiting** : 10 tentatives / 15 min sur le login ; 5 soumissions / 60 min sur le formulaire de contact ; compteurs PostgreSQL en production
- **CSP** : Content-Security-Policy stricte, dérivée de `SITE_URL` (pas de CDN externe)
- **HSTS** : max-age 2 ans avec `includeSubDomains; preload`
- **TLS base** : `sslmode` de l'URL, puis `PGSSLMODE`, puis `NODE_ENV` pour les hôtes distants (voir section dédiée)
- **Headers statiques** : Caddy applique les cinq headers de sécurité et un `Cache-Control: public, max-age=31536000, immutable` à `/_astro/*`, `/images/*`, `/videos/*`, `favicon.ico` et `icon-*.png` (les fichiers statiques Astro ne passent pas par le middleware) ; HTML, admin et API restent `private, no-store`
- **Auth guards** : toutes les actions admin vérifient `adminGuard(ctx)`
- **SQL** : Drizzle ORM paramétré, `escapeLikePattern()` sur les recherches LIKE
