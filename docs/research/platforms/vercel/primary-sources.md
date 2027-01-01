> Déplacé depuis `docs/research/vercel-primary.md` lors de la réorganisation documentaire. Le contenu de recherche est conservé ; vérifier la date et les sources avant toute réutilisation opérationnelle.

# Cible Vercel — recherche « sources primaires »

Périmètre : uniquement `vercel.com/docs`, `docs.astro.build`, et les fichiers de ce dépôt. Aucun blog, tutoriel tiers, ni libellé d'interface inventé. Les guillemets anglais sont **verbatim** ; les traductions françaises sont paraphrasées et signalées comme telles. Date de consultation initiale : 2026-12-18 ; revalidation ciblée des sources Astro/Vercel : 2027-01-01.

## Sources consultées

| Source | URL |
| --- | --- |
| Vercel — Astro on Vercel | https://vercel.com/docs/frameworks/frontend/astro (résolu depuis https://vercel.com/docs/frameworks/astro) |
| Vercel — Deploying Git Repositories | https://vercel.com/docs/git |
| Vercel — Configuring a Build | https://vercel.com/docs/builds/configure-a-build |
| Vercel — Environment variables | https://vercel.com/docs/environment-variables |
| Vercel — Functions runtimes (filesystem) | https://vercel.com/docs/functions/runtimes#file-system-support |
| Vercel — Working with domains | https://vercel.com/docs/domains/working-with-domains |
| Vercel — Adding & Configuring a Custom Domain | https://vercel.com/docs/domains/working-with-domains/add-a-domain |
| Astro — Deploy your Astro Site to Vercel | https://docs.astro.build/en/guides/deploy/vercel/ |
| Astro — `@astrojs/vercel` | https://docs.astro.build/en/guides/integrations-guide/vercel/ |

---

## 1. Documentation Vercel

### 1.1 Importer un dépôt Git

https://vercel.com/docs/git :

> "Setting up your GitHub, GitLab, Bitbucket, or Origin repository on Vercel is only a matter of clicking the [\"New Project\"](https://vercel.com/new) button on the top right of your dashboard and following the steps."

Écran de configuration (même page, liste verbatim) :

> "You can:
> - Customize the project's name
> - Select [a **Framework Preset**](https://vercel.com/docs/builds/configure-a-build#framework-preset)
> - Select the root directory of your project
> - Configure [Build Output Settings](https://vercel.com/docs/builds/configure-a-build#build-command)
> - Set [Environment Variables](https://vercel.com/docs/environment-variables)"

> "When your settings are correct, you can select the **Deploy** button to initiate a deployment."

https://docs.astro.build/en/guides/deploy/vercel/ (source Astro, mais décrit l'UI Vercel) :

> "1. Push your code to your online Git repository (GitHub, GitLab, BitBucket).
> 2. [Import your project](https://vercel.com/new) into Vercel.
> 3. Vercel will automatically detect Astro and configure the right settings."

https://vercel.com/docs/git :

> "Vercel allows for **automatic deployments on every branch push** and merges onto the [production branch](https://vercel.com/docs/git#production-branch) of your [GitHub](https://vercel.com/docs/git/vercel-for-github), [GitLab](https://vercel.com/docs/git/vercel-for-gitlab), [Bitbucket](https://vercel.com/docs/git/vercel-for-bitbucket), [Origin](https://vercel.com/docs/git/vercel-for-origin), and [Azure DevOps Pipelines](https://vercel.com/docs/git/vercel-for-azure-pipelines) projects."

> "When you create a new Project from a Git repository on Vercel, the Production Branch will be selected in the following order: - The `main` branch. - If not present, the `master` branch [...] - If not present, the Git repository's default branch."

### 1.2 Framework preset Astro

https://vercel.com/docs/builds/configure-a-build :

> "Inside the Framework Preset settings, use the drop-down menu to select the framework of your choice. This selection will be used for **all deployments** within your Project."

> "- **Astro**: Astro is a new kind of static site builder for the modern web. Powerful developer experience meets lightweight output."

> "In several use cases, Vercel automatically detects your project's framework and sets the best settings for you."

> "However, if no framework is detected, \"Other\" will be selected. In this case, the Override toggle for the Build Command will be enabled by default so that you can enter the build command manually."

https://vercel.com/docs/frameworks/frontend/astro :

> "You can deploy a static Astro app to Vercel with zero configuration."

### 1.3 Build command et output directory — valeurs par défaut

https://vercel.com/docs/builds/configure-a-build :

> "Vercel uses your framework's default Build Command unless you override it."

> "To change the command for the whole project, turn on **Override** for **Build Command** and enter your command. The `buildCommand` property in [`vercel.json`](https://vercel.com/docs/project-configuration/vercel-json#buildcommand) or [`vercel.ts`](https://vercel.com/docs/project-configuration/vercel-ts#buildcommand) takes precedence over the dashboard setting for deployments from that commit."

> "After building a project, most frameworks output the resulting build in a directory. Only the contents of this **Output Directory** will be served statically by Vercel."

> "If Vercel detects a framework, the output directory will automatically be configured."

> "If you would like to override the Output Directory for a **specific deployment**, add [`outputDirectory`](https://vercel.com/docs/project-configuration/vercel-json#outputdirectory) to your `vercel.json` configuration."

Cas « Other » uniquement :

> "Choose \"Other\" as the Framework Preset. This sets the output directory as `public` if it exists or `.` (root directory of the project) otherwise"

> "Note: If you update the **Override** setting, it will be applied on your next deployment."

**Valeurs exactes par défaut pour le preset Astro (commande et dossier) : non documenté** sur ces pages : elles disent seulement que Vercel « automatically [...] sets the best settings » et « automatically configure[s] » l'output directory, sans publier les valeurs. Aucun document consulté n'indique que Vercel lit `dist-vercel`, ni qu'il injecte `ASTRO_ADAPTER=vercel`.

Vercel utilise les scripts npm/pnpm détectés :

> "Vercel auto-detects the install command during the build step. It installs dependencies from `package.json`, including `devDependencies`"

> "You can enable Corepack by adding an [environment variable](https://vercel.com/docs/environment-variables) with name `ENABLE_EXPERIMENTAL_COREPACK` and value `1` to your Project. Then, set the [`packageManager`](https://nodejs.org/docs/latest-v16.x/api/packages.html#packagemanager) property in the `package.json` file in the root of your repository."

> "Vercel ends a build when it reaches the [maximum build duration]".

Variables système documentées :

> "`VERCEL_ENV` is `production`, `preview`, or `development`."

> "`VERCEL_GIT_COMMIT_REF` holds the Git branch name regardless of the environment."

### 1.4 Variables d'environnement

https://vercel.com/docs/environment-variables :

> "Environment variables are key-value pairs configured outside your source code so that each value can change depending on the [Environment](https://vercel.com/docs/deployments/environments). These values are encrypted at rest."

> "When adding variables in the dashboard or with the CLI, choose **Config** or **Secret** for each variable. Config values stay readable to authorized members while Secret values are write-only after saving."

> "Your source code can read these values to change behavior during the [Build Step](https://vercel.com/docs/builds/configure-a-build) or during [Function](https://vercel.com/docs/functions) execution."

> "Any change you make to environment variables are not applied to previous deployments, they only apply to new deployments."

> "To add many variables at once, such as when you move a project from another platform, use an existing `.env` file. In the **Add Environment Variable** form, paste the file's contents into the **Key** field, or select **Import .env** and choose the file. Vercel creates one variable for each line."

Environnements (tableau) : **Production**, **Preview**, **Custom environments**, **Development** ; citation :

> "The Environment Variable is applied to your next Production Deployment. To create a Production Deployment, push a commit to the [Production Branch](https://vercel.com/docs/git#production-branch) (usually `main`) or run `vercel --prod`."

> "Environment variables for local development are defined in the `.env.local` file."

> "You can use the `vercel env pull` command to automatically create and populate the `.env.local` file with the environment variables from your Vercel project"

Taille :

> "Developers on all plans using the runtimes stated below can use a total of **64 KB** in Environment Variables **per-Deployment** on Vercel."

> "functions and Middleware using the `edge` runtime are limited to 5KB per Environment Variable."

Avertissement documenté (spécifique à Next.js, non transposable tel quel ici) :

> "A `NEXT_PUBLIC_` variable is `undefined` in the browser — Next.js inlines `NEXT_PUBLIC_` variables into the client bundle at build time. Dynamic lookups such as `process.env[name]` aren't inlined."

### 1.5 Domaines personnalisés et DNS

https://vercel.com/docs/domains/working-with-domains/add-a-domain :

> "You can manage all domain settings related to a project from **Settings** and then **Domains** in the sidebar, regardless of whether you are using [apex domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain#apex-domains) or [subdomains](https://vercel.com/docs/domains/working-with-domains/add-a-domain#subdomains) in your project."

> "From the **Domains** page, click the **Add Existing** button:"

> "If you add an apex domain (e.g. `example.com`) to the project, Vercel will prompt you to add the `www` subdomain prefix."

> "If the domain is in use by another Vercel account or team, you will need to verify access to the domain, with a **TXT** record"

> "If you're using an [**Apex domain**](https://vercel.com/docs/domains/working-with-domains/add-a-domain#apex-domains) (e.g. example.com), you will need to configure it with an **A** record"

> "If you're using a [**Subdomain**](https://vercel.com/docs/domains/working-with-domains/add-a-domain#subdomains) (e.g. docs.example.com), you will need to configure it with a **CNAME** record. Each project has a unique CNAME record e.g. `d1d4fc829fe7bc7c.vercel-dns-017.com`."

> "Copy the `TXT` record Vercel shows. It is always created at `_vercel` on the apex domain (`_vercel.example.com`)."

> "Run [`vercel domains add`](https://vercel.com/docs/cli/domains) with your domain and project name: `vercel domains add example.com [project]`"

https://vercel.com/docs/domains/working-with-domains :

> "When you buy a domain through Vercel, we configure and set the nameservers, which means you do not need to set any DNS records or make any configurations. It just works."

> "When you buy a custom domain through a third-party, you can use the [add a custom domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain) workflow to configure the DNS records. [...] Otherwise, you must configure nameservers and DNS records through your domain registrar."

> "This is accessed by selecting the project that you wish to assign the domain to and navigating to **Settings > Domains**."

> "Vercel does not provide a mail service for domains purchased with or transferred into it"

> "When you create a deployment on Vercel, we automatically assign it a domain based on your project name and ending in `.vercel.app`."

---

## 2. Documentation Astro

### 2.1 Adaptateur requis pour le rendu à la demande

https://docs.astro.build/en/guides/deploy/vercel/ :

> "Your Astro project is a static site by default. You don't need any extra configuration to deploy a static Astro site to Vercel."

> "Add [the Vercel adapter](https://docs.astro.build/en/guides/integrations-guide/vercel/) to enable [on-demand rendering](https://docs.astro.build/en/guides/on-demand-rendering/) in your Astro project with the following `astro add` command. This will install the adapter and make the appropriate changes to your `astro.config.mjs` file in one step."

Commande documentée : `npx astro add vercel`.

> "Vercel will automatically detect Astro and configure the right settings."

> "When asked `Want to override the settings? [y/N]`, choose `N`."

https://docs.astro.build/en/guides/integrations-guide/vercel/ :

> "This adapter allows Astro to deploy your on-demand rendered routes and features to Vercel, including [server islands](https://docs.astro.build/en/guides/server-islands/), [actions](https://docs.astro.build/en/guides/actions/), and [sessions](https://docs.astro.build/en/guides/sessions/)."

> "If you're using Astro as a static site builder, you only need this adapter if you are using additional Vercel services (e.g. [Vercel Web Analytics](https://vercel.com/docs/analytics), [Vercel Image Optimization](https://vercel.com/docs/image-optimization)). Otherwise, you do not need an adapter to deploy your static site."

> "Now, you can enable [on-demand rendering per page](https://docs.astro.build/en/guides/on-demand-rendering/#enabling-on-demand-rendering), or set your build output configuration to `output: 'server'` to [server-render all your pages by default](https://docs.astro.build/en/guides/on-demand-rendering/#server-mode)."

> "You can deploy by CLI (`vercel deploy`) or by connecting your new repo in the [Vercel Dashboard](https://vercel.com/). Alternatively, you can create a production build locally: `astro build` / `vercel deploy --prebuilt`"

> "The `@astrojs/vercel` adapter supports specific Node.js versions for deploying your Astro project on Vercel."

La page Astro consultée le 2027-01-01 affiche la version `v12.0.3` ([documentation de l'adaptateur](https://docs.astro.build/en/guides/integrations-guide/vercel/)). Il faut distinguer cette version affichée par la documentation de l'état du dépôt : `package.json` déclare la plage `^12.0.2` et `pnpm-lock.yaml` verrouille actuellement `12.0.2`. Cette revalidation documentaire ne met pas à jour la dépendance et ne présume pas d'une installation en `12.0.3`.

### 2.2 Appel exact de `astro.config.mjs`

Installation manuelle (https://docs.astro.build/en/guides/integrations-guide/vercel/) :

> "First, add the `@astrojs/vercel` adapter to your project's dependencies using your preferred package manager: `npm install @astrojs/vercel`"

> "Then, add the adapter to your `astro.config.*` file:"

```js
// astro.config.mjs — citation de docs.astro.build (retour à la ligne normalisé)
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
export default defineConfig({
  // ...
  adapter: vercel(),
});
```

Variante Serverless documentée sur https://vercel.com/docs/frameworks/frontend/astro (import **différent**, avec `output`) :

> "Configure your project. In your `astro.config.ts` file, import either the `serverless` or `static` plugin, and set the output to `server` or `static` respectively:"

```js
import { defineConfig } from 'astro/config';
// Import /serverless for a Serverless SSR site
import vercelServerless from '@astrojs/vercel/serverless';

export default defineConfig({
  output: 'server',
  adapter: vercelServerless(),
});
```

> "To deploy a server-rendered Astro app, or a static Astro site with Vercel features like Web Analytics and Image Optimization, you must: 1. Add [Astro's Vercel adapter]"

**Divergence documentée à noter** : la page Vercel importe `@astrojs/vercel/serverless` avec `output: 'server'` ; la page Astro importe `@astrojs/vercel` avec `adapter: vercel()` (sans `output` obligatoire). Ce dépôt suit la variante Astro (`vercel()` depuis `@astrojs/vercel`), voir §3.

### 2.3 `isr`, serverless et edge

https://docs.astro.build/en/guides/integrations-guide/vercel/, section `isr` :

> "**Type:** `boolean | VercelISRConfig` **Default:** `false` **Available for:** Serverless"

> "Allows your project to be deployed as an [ISR (Incremental Static Regeneration)](https://vercel.com/docs/incremental-static-regeneration) function, which caches your on-demand rendered pages in the same way as prerendered pages after first request."

> "Note that ISR function requests do not include search params, similar to [requests](https://docs.astro.build/en/reference/api-reference/#request) in static mode."

> "By default, an ISR function caches for the duration of your deployment. You can further control caching by setting an expiration time, or by excluding particular routes from ISR caching entirely."

> "By default, Astro bundles your [middleware](https://docs.astro.build/en/guides/middleware/) into the ISR function. This means it only runs when that function runs: on a cache miss or a regeneration, not on a cache hit."

Section « Running Astro middleware on Vercel Edge Functions » :

> "When `middlewareMode` is set to `'edge'`, an edge function will execute your middleware code for every request to an [on-demand rendered route](https://docs.astro.build/en/guides/on-demand-rendering/), including routes cached by [`isr`](https://docs.astro.build/en/guides/integrations-guide/vercel/#isr). Static assets and prerendered pages are served from Vercel's filesystem and do not invoke your middleware."

> "For on-demand rendered pages, the `context.locals` object is serialized using JSON and sent in a header for the serverless function, which performs the rendering. As a security measure, the serverless function will refuse to serve requests with a `403 Forbidden` response unless they come from the generated edge function."

> "This is an opt-in feature. To enable it, set `middlewareMode` to `'edge'`"

Autres options : `maxDuration` (« **Available for:** Serverless », « Use this property to extend or limit the maximum duration (in seconds) that Serverless Functions can run before timing out. »), `includeFiles`, `excludeFiles`, `staticHeaders`, `skewProtection`, `imagesConfig`, `imageService`, `devImageService`, `webAnalytics`, `Sessions`.

https://vercel.com/docs/frameworks/frontend/astro, ISR :

> "To enable ISR in Astro, you need to use the [Vercel adapter] and set `isr` to `true` in your configuration in `astro.config.mjs`"

> "**💡 Note:** ISR function requests do not include search params, similar to requests in static mode."

> "When you [enable SSR with Astro's Vercel adapter](https://vercel.com/docs/frameworks/frontend/astro#using-vercel's-features-with-astro), **all** of your routes will be server-rendered as Vercel functions by default."

> "Astro middleware is not the same as Vercel's Routing Middleware, which has to be placed at the root directory of your project, outside `src`."

> "Rewrites only work for static files with Astro. You must use [Vercel's Routing Middleware] for rewrites. You should not use `vercel.json` to rewrite URL paths with astro projects; doing so produces inconsistent behavior, and is not officially supported."

---

## 3. Ce dépôt — faits exacts

### 3.1 `astro.config.mjs` (sélecteur d'adaptateur et `outDir`)

Citations verbatim (lignes 22–31) :

```js
// Le même dépôt produit deux artefacts : le serveur Node standalone (défaut,
// utilisé par Docker/Render et les tests de smoke) et le build Vercel. Le choix
// se fait au moment du build, sans toucher au code source, via `ASTRO_ADAPTER`.
// L'adaptateur Vercel n'est instancié que lorsqu'il est explicitement sélectionné.
const isVercel = process.env.ASTRO_ADAPTER === 'vercel';
const adapter = isVercel ? vercel() : node({ mode: 'standalone' });

// Chaque cible écrit dans son propre dossier : un build Vercel ne doit jamais
// nettoyer ni remplacer l'artefact Node utilisé par Docker/Render et le smoke.
const outDir = isVercel ? 'dist-vercel' : 'dist';
```

Imports (lignes 2–3) : `import node from '@astrojs/node';` et `import vercel from '@astrojs/vercel';`. Aucune option `isr`, `output` ou `middlewareMode` n'est passée à `vercel()` : l'appel est **nu**.

`site` est résolu au chargement de la config (lignes 10–20) :

```js
let site;
try {
  site = getDeploymentConfig().publicOrigin;
} catch {
  // Build sans environnement : l'origine sera résolue à chaque requête.
}
```

Autres faits : `compressHTML: true`, i18n `routing: 'manual'`, image service `astro/assets/services/sharp`, `server.port: 4321`, `server.host: true`, `telemetry: false`.

### 3.2 `package.json`

Scripts exacts cités :

```json
"dev": "astro dev",
"build": "astro build",
"preview": "astro preview",
"start": "node dist/server/entry.mjs",
```

```json
"packageManager": "pnpm@12.29.0",
"engines": { "node": ">=22.23.4 <25" }
```

Dépendances déclarées : `"astro": "^7.5.2"`, `"@astrojs/vercel": "^12.0.2"`, `"@astrojs/node": "^11.2.1"`. `pnpm-lock.yaml` résout `@astrojs/vercel` en `12.0.2` à la tête auditée. Le script `build` est commun aux deux cibles : c'est `ASTRO_ADAPTER` qui change l'artefact, pas la commande.

### 3.3 `.github/workflows/check.yml` — étape de build Vercel

Citation exacte (lignes 133–138) :

```yaml
# The adapters write to separate directories (dist and dist-vercel), so
# this build does not touch the Node artifact used by prod-smoke.
- name: Build Vercel artifact
  env:
    ASTRO_ADAPTER: vercel
  run: pnpm build
```

L'étape précédente est `- run: pnpm build` (ligne 89) pour l'artefact Node, suivie de `node scripts/prod-smoke.mjs` (ligne 97). Le build Vercel de la CI **ne fait pas** de smoke d'exécution. `check.yml` ne contient aucune référence à Vercel en dehors de cette étape.

La CI prépare aussi, pour le job, `DATABASE_URL`, `POSTGRES_*`, `ASTRO_TELEMETRY_DISABLED: "1"`, un `.env` écrit avec `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, puis `SAXON_CP=/opt/saxon/Saxon-HE-13.1.jar:/opt/saxon/xmlresolver-6.1.0.jar:/opt/saxon/xmlresolver-6.1.0-data.jar` et `VERAPDF_PATH` via `$GITHUB_ENV`. Ce sont des chemins du runner GitHub, pas des valeurs documentées pour Vercel.

### 3.4 `.env.example` — variables requises

En-tête (lignes 1–3) : `# Required in every environment`. Valeurs non commentées :

```dotenv
DATABASE_URL=postgresql://postgres:<LOCAL_DB_PASSWORD>@db:5432/rochers_blancs?sslmode=disable
BETTER_AUTH_SECRET=<RANDOM_SECRET_AT_LEAST_32_CHARS>
SITE_URL=https://lesrochersblancs.fr
```

> "better-auth session secret: at least 32 random characters. Never commit it."

> "Single public origin used for canonical URLs, auth trusted origin, CSP, sitemap and Caddy. Must be an absolute http(s) URL with no credentials and no path. In production it MUST be https (except localhost)."

> "Legacy alias (deprecated): BETTER_AUTH_URL is read only when SITE_URL is absent."

TLS (lignes 37–48) : priorité `sslmode` dans `DATABASE_URL`, puis `PGSSLMODE`, sinon désactivé pour loopback/`db` et requis en production pour les hôtes distants ; « Managed databases in production should always use ?sslmode=require explicitly. »

SMTP (lignes 100–127) : `SMTP_PROVIDER` (`NODEMAILER | RESEND | BREVO | LOG`), `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, `CONTACT_EMAIL`, `SMTP_TEST_TO`, `SMTP_HOST`, `SMTP_PORT` (défaut 587), `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `RESEND_API_KEY`, `BREVO_API_KEY`. Citation exacte :

> "The app always BOOTS without SMTP: public pages and /api/health work. In production, email verification is nevertheless REQUIRED, and any flow that would deliver mail (sign-up verification email, verification resend, password reset, account deletion) FAILS unless a real provider is configured below. Token-bearing emails are never silently written to the LOG outbox in production. Configure a real provider (NODEMAILER, RESEND or BREVO) before allowing sign-ups or password resets in production."

Facturation (lignes 133–145) : `INVOICE_DOCUMENTS_DIR` (défaut `storage/invoices`), `INVOICE_SCHEMAS_DIR` (optionnel, défaut `src/modules/invoicing/emission/schemas`), `VERAPDF_PATH` (optionnel), `SAXON_CP` (optionnel ; « Separate several jars with ';' on Windows or ':' on Linux/macOS. »). Autres : `UPLOADS_DIR` (défaut `storage/uploads`), `ALLOW_LEGACY_UPLOAD_FALLBACK=false`, `HOST`, `PORT`, `PUBLIC_ORIGIN`, `NODE_ENV` (laissé commenté en production), `DB_WAIT_*`, `ADMIN_*`.

### 3.5 `src/core/deployment-config.ts`

Messages d'erreur exacts :

> "SITE_URL must be set to the public origin (for example https://lesrochersblancs.fr)"

> "SITE_URL must use http or https"

> "SITE_URL must use https in production"

> "SITE_URL must not contain credentials"

> "DATABASE_URL is required to resolve SSL mode"

> "Unknown SSL mode \"${mode}\" (set PGSSLMODE or the sslmode query parameter in DATABASE_URL)"

Commentaire décisif sur le différé au runtime (lignes 98–102) :

```ts
// Astro loads this module at config/build time — with NODE_ENV=production
// during `astro build` — before any database URL is supplied (the Dockerfile
// deliberately has no .env). No TLS decision is possible without the URL;
// the DB layer still requires it to connect at runtime. Resolving it here
// would make every image build fail, so defer entirely until the URL exists.
const ssl: false | "require" = env.DATABASE_URL
  ? resolveSsl(env.DATABASE_URL, env.NODE_ENV, env.PGSSLMODE)
  : false;
```

`loadProjectEnv()` (lignes 12–19) tente `process.loadEnvFile(".env")` uniquement si `env === process.env`, sinon « In a container the environment is supplied directly; no .env file is present. »

### 3.6 Stockage / uploads (chemins disque, pas des URL)

`src/core/uploads.ts` (lignes 5–8) :

```ts
const configuredUploadsDir = process.env.UPLOADS_DIR ?? import.meta.env.UPLOADS_DIR ?? 'storage/uploads';
const explicitUploadsDir = process.env.UPLOADS_DIR ?? import.meta.env.UPLOADS_DIR;
const allowLegacyUploadFallback = (process.env.ALLOW_LEGACY_UPLOAD_FALLBACK ?? import.meta.env.ALLOW_LEGACY_UPLOAD_FALLBACK ?? '').toLowerCase() === 'true';
const legacyUploadsDir = resolve(process.cwd(), 'public', 'uploads');
```

`getUploadsRoot()` renvoie `resolve(process.cwd(), configuredUploadsDir)`. Le dépôt ne documente aucun stockage d'objets : les fichiers sont lus/écrits sur un **système de fichiers local** (`node:fs`). Aucun code Vercel-specific (pas de `@vercel/blob`, pas de `vercel.json`) n'a été trouvé dans les fichiers consultés.

**Limite de la plateforme revalidée le 2027-01-01** : la documentation Vercel indique que le système de fichiers des fonctions Node est en lecture seule, avec `/tmp` inscriptible jusqu'à 500 MB ; les fichiers `/tmp` appartiennent à une seule instance et disparaissent à son arrêt. Le runtime Edge n'a pas d'accès au système de fichiers. Ces faits confirment que les répertoires locaux du projet ne constituent pas une persistance durable sur Vercel ([Vercel Functions runtimes](https://vercel.com/docs/functions/runtimes#file-system-support)).

`src/modules/invoicing/emission/storage.ts` ligne 25 : `return resolve(process.env.INVOICE_DOCUMENTS_DIR ?? 'storage/invoices');`
`src/modules/invoicing/emission/official-validation.ts` : `process.env.INVOICE_SCHEMAS_DIR ?? 'src/modules/invoicing/emission/schemas'` (l. 31), `process.env.VERAPDF_PATH` (l. 54), `process.env.SAXON_CP?.trim()` (l. 115).

`src/db/index.ts` ligne 6 : `const connectionString = process.env.DATABASE_URL ?? import.meta.env.DATABASE_URL;`
`src/auth/index.ts` ligne 19 : `const authSecret = import.meta.env.BETTER_AUTH_SECRET ?? process.env.BETTER_AUTH_SECRET;`

`docs/deployment/verification.md` (ligne 28), cité tel quel :

> "sur la cible Vercel, seul le succès du build est vérifié, sans smoke d'exécution ni comportement d'hébergement, ceux-ci nécessitant un déploiement Vercel."

---

## 4. Variables à définir dans Vercel — build vs runtime

Fait Vercel pertinent : « Your source code can read these values to change behavior during the [Build Step] or during [Function] execution. » et « Any change you make to environment variables are not applied to previous deployments, they only apply to new deployments. »

### À définir au **build** (obligatoire pour obtenir l'artefact attendu)

| Variable | Valeur | Preuve dépôt |
| --- | --- | --- |
| `ASTRO_ADAPTER` | `vercel` | `astro.config.mjs` l. 26–31 ; `check.yml` l. 135–138 (`ASTRO_ADAPTER: vercel` puis `pnpm build`) |

Sans cette variable, `pnpm build` produit `dist/server/entry.mjs` avec `@astrojs/node` et **non** `dist-vercel`. Aucune page Vercel consultée ne documente l'injection de cette variable ; elle doit donc être renseignée explicitement dans la configuration de build Vercel (méthode exacte : non documenté ici, §6).

`SITE_URL` intervient aussi au chargement de `astro.config.mjs` via `getDeploymentConfig().publicOrigin`, **mais dans un `try/catch`** : le build réussit sans lui, auquel cas `site` reste absent et l'origine est « résolue à chaque requête » (commentaire l. 19). Même logique pour `BETTER_AUTH_URL` (alias, `.env.example` l. 20).

### À définir au **runtime** (exigences du dépôt)

| Variable | Statut d'après le dépôt | Source |
| --- | --- | --- |
| `DATABASE_URL` | Requise dans chaque environnement ; `resolveSsl()` lève « DATABASE_URL is required to resolve SSL mode » si absente | `.env.example` l. 8 ; `deployment-config.ts` l. 43 |
| `BETTER_AUTH_SECRET` | Requise, ≥ 32 caractères aléatoires | `.env.example` l. 12–13 ; `src/auth/index.ts` l. 19 |
| `SITE_URL` | Requise, origine publique absolue, https en production | `.env.example` l. 15–20 ; `deployment-config.ts` l. 68–88 |
| `SMTP_*` | Optionnel au démarrage ; **requis en production** pour inscription, renvoi de vérification, reset mot de passe, suppression de compte, notification de contact et envoi de facture | `.env.example` |
| `INVOICE_ISSUER_VAT_ID`, `INVOICE_ISSUER_SIREN` | Requis pour une émission EN 16931 standard avec les outils officiels ; les tests et la CI les fournissent explicitement | `.env.example` ; `src/modules/invoicing/emission/config.ts` |
| `INVOICE_SCHEMAS_DIR` | Optionnel (défaut `src/modules/invoicing/emission/schemas`) | `.env.example` ; `official-validation.ts` l. 31 |
| `SAXON_CP` | Optionnel (classpath Saxon HE) ; les chemins `/opt/saxon/...` viennent du runner CI, pas d'un standard Vercel | `.env.example` l. 145 ; `check.yml` l. 86 ; `official-validation.ts` l. 115 |
| `PGSSLMODE`, `NODE_ENV` | Optionnels ; `NODE_ENV=production` durcit `SITE_URL` (https), les origines de confiance, les compteurs de rate-limit et le TLS | `.env.example` l. 26–48 ; `deployment-config.ts` l. 82–105 |
| `UPLOADS_DIR`, `ALLOW_LEGACY_UPLOAD_FALLBACK`, `INVOICE_DOCUMENTS_DIR`, `VERAPDF_PATH`, `PUBLIC_ORIGIN`, `ADMIN_*` | Optionnels / spécifiques aux flux locaux et Docker | `.env.example` l. 69–94, 133–158 |

Points de distinction documentés uniquement par le dépôt :

- `deployment-config.ts` l. 98–102 : la décision TLS est **différée au runtime** si `DATABASE_URL` est absente au build (sinon « every image build fail »).
- `astro.config.mjs` l. 10–14 : « toutes les pages sont SSR et `getDeploymentConfig()` relit l'origine au runtime (SITE_URL ou BETTER_AUTH_URL depuis .env.render), donc `site` peut rester absent du build sans conséquence ».
- Plusieurs modules lisent `import.meta.env.X` **avant** `process.env.X` (`src/db/index.ts`, `src/auth/index.ts`, `src/core/uploads.ts`). La documentation Vercel consultée ne précise pas le comportement de ces accès sous l'adaptateur Astro ; aucune affirmation supplémentaire n'est faite ici.
- Le dépôt n'utilise pas de préfixe `VITE_` / `PUBLIC_` documenté pour ces variables ; la note Vercel sur `NEXT_PUBLIC_` est Next.js-spécifique et n'est pas transposée.

---

## 5. L'artefact Node standalone peut-il être déployé sur Vercel ?

**Non documenté comme cible Vercel.** Faits cités :

- Astro, `@astrojs/vercel` : « This adapter allows Astro to deploy your on-demand rendered routes and features to Vercel, including server islands, actions, and sessions. » et « If you're using Astro as a static site builder, you only need this adapter if you are using additional Vercel services [...] Otherwise, you do not need an adapter to deploy your static site. » → pour du SSR, la cible documentée est l'adaptateur Vercel.
- Vercel, « Astro on Vercel » : « To deploy a server-rendered Astro app, or a static Astro site with Vercel features like Web Analytics and Image Optimization, you must: 1. Add Astro's Vercel adapter » ; et « When you enable SSR with Astro's Vercel adapter, all of your routes will be server-rendered as Vercel functions by default. »
- Astro, `@astrojs/vercel` : « You can deploy by CLI (`vercel deploy`) or by connecting your new repo in the Vercel Dashboard. Alternatively, you can create a production build locally: `astro build` / `vercel deploy --prebuilt` ». C'est le seul chemin « build local → Vercel » documenté, et il suppose l'adaptateur Vercel.
- Vercel, « Configuring a Build » liste un preset **« Container: Deploy any project as a container image built from a Dockerfile. »** — ce dépôt a un `Dockerfile` pour Render, mais aucun document consulté ne décrit le déploiement de ce conteneur sur Vercel ; cette voie est donc **non documentée ici**.
- Ce dépôt : `start: "node dist/server/entry.mjs"` est le point d'entrée du serveur Node standalone utilisé par Docker/Render et `prod-smoke.mjs` (`check.yml` l. 89–97) ; `docs/deployment/verification.md` l. 28 précise que la cible Vercel est un build distinct, « sans smoke d'exécution ni comportement d'hébergement ».

Conclusion conforme aux sources : le chemin documenté est `ASTRO_ADAPTER=vercel pnpm build` (artefact `dist-vercel`) puis import Git ou `vercel deploy` / `vercel deploy --prebuilt`. Le déploiement direct de `dist/server/entry.mjs` sur Vercel n'est décrit par aucune source consultée : **non documenté ici**, et il ne doit pas être présenté comme une procédure officielle.

---

## 6. Non documenté ici

Éléments explicitement absents des sources primaires consultées — ne pas inventer :

1. **Valeurs par défaut exactes** du Build Command et de l'Output Directory pour le preset Astro : « Vercel automatically configures [...] » est dit, mais les valeurs ne sont pas publiées sur `vercel.com/docs/builds/configure-a-build` ni sur `vercel.com/docs/frameworks/frontend/astro`.
2. **Mécanisme exact pour injecter `ASTRO_ADAPTER=vercel`** dans un projet Vercel (champ d'interface, emplacement, étape) : non documenté. Les docs ne mentionnent que les environnements Production/Preview/Development, **pas d'environnement « Build-only »** nommé.
3. **Libellés exacts des boutons/champs Vercel** au-delà de ceux réellement cités : `New Project`, `Deploy`, `Framework Preset`, `Override`, `Build Command`, `Output Directory`, `Root Directory`, `Settings`, `Domains`, `Add Existing`, `Set Up Vercel DNS`, `Add Environment Variable`, `Import .env`, `Create Deployment`, `Branch Tracking`, `Save`. Tout autre libellé (ex. « Add Environment Variable » dans un onglet nommé autrement, « Deployment Settings », etc.) : **non documenté ici**.
4. **Ordre des champs et descriptions UI** de l'écran d'import : la page `/docs/git` énumère ce qui peut être configuré sans reproduire l'écran complet.
5. **Valeur du CNAME unique** à utiliser pour `lesrochersblancs.fr` : les docs donnent un exemple (`d1d4fc829fe7bc7c.vercel-dns-017.com`) et l'adresse d'enregistrement A ; la valeur réelle est générée par le tableau de bord et n'est pas documentée statiquement.
6. **Support Vercel de `SAXON_CP` / `VERAPDF_PATH`** et de leurs chemins `/opt/saxon/...` : ces valeurs viennent du runner GitHub Actions (`check.yml`), aucune source Vercel/Astro ne les documente. De même, la disponibilité d'un Java / VeraPDF dans le runtime Vercel n'est pas documentée ici.
7. **Configuration du stockage de fichiers** sur Vercel : le dépôt utilise un disque local (`storage/uploads`, `storage/invoices`) et aucun document consulté ne décrit la persistance de ces chemins dans le runtime Vercel ni une alternative (Blob, etc.).
8. **Migrations et seed sur Vercel** : `pnpm db:migrate`, `pnpm db:seed`, `pnpm seed:admin` existent dans `package.json` et sont exécutés en CI (`check.yml` l. 90–95), mais aucune source ne documente leur exécution dans un déploiement Vercel.
9. **Node version à sélectionner dans Vercel** : Astro dit « The `@astrojs/vercel` adapter supports specific Node.js versions [...] click on the settings tab for a project and scroll down to “Node.js Version” section » sans lister de valeur ; le dépôt exige `>=22.23.4 <25`. Le réglage exact à saisir : non documenté ici.
10. **Durée maximale de build, limites de plan, tarifs, et comportement du health check `/api/health` sur Vercel** : non documenté dans les sources consultées (le health check est documenté pour Render dans `docs/deployment/verification.md` et `docs/onrender/health-checks.md`).
11. **`vercel.json` / `vercel.ts`** : les docs mentionnent `buildCommand`, `outputDirectory`, `framework`, `functions`, `headers`, mais ce dépôt n'en contient pas (`glob **/*vercel*` dans `docs/` : aucun fichier) ; aucun exemple complet n'est cité ici faute de besoin documenté.

---

## 7. Adresse client pour le rate limiting

Complément vérifié le 19 décembre 2026 : Vercel documente `x-forwarded-for` comme l'IP publique du client et indique qu'il réécrit cet en-tête derrière un proxy pour empêcher son usurpation ([Request headers](https://vercel.com/docs/headers/request-headers#x-forwarded-for)). L'adaptateur `@astrojs/vercel` installé dans ce dépôt transmet cette adresse à Astro comme `clientAddress` (`node_modules/@astrojs/vercel/dist/serverless/entrypoint.js`).

Conséquence : lorsque `VERCEL=1`, `src/core/intake-policy.ts` utilise directement cette adresse fournie par l'adaptateur et ignore les en-têtes de transfert dans le calcul du bucket. Aucune allowlist d'IPs de proxies n'est nécessaire ; une variable `TRUSTED_PROXY_IPS` explicite conserve la priorité pour une configuration personnalisée.
