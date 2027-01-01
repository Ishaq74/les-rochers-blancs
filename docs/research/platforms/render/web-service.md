> Déplacé depuis `docs/research/render-web-service-primary.md` lors de la réorganisation documentaire. Le contenu de recherche est conservé ; vérifier la date et les sources avant toute réutilisation opérationnelle.

# Web Service Render — création depuis un dépôt GitHub avec Dockerfile, déploiement et configuration (rebuild de zéro)

Date : 2026-12-16, complétée le 19 décembre 2026. Périmètre : **document de recherche**. Les sections 1 à 6 et 8 utilisent uniquement des pages primaires officielles `render.com/docs` ; la section 7 ajoute un article officiel Render et la documentation officielle Cloudflare pour l'adresse client. Aucun blog ni wiki tiers. Chaque affirmation est rattachée à une URL exacte et, autant que possible, à la phrase exacte (en anglais) telle que publiée ; les choix d'implémentation du dépôt sont distingués des faits documentés. Les pages canoniques ont été récupérées dans leur rendu Markdown officiel (`https://render.com/docs/<slug>.md`) ; l'index officiel `https://render.com/llms.txt` a servi à retrouver les pages liées. Aucun libellé de champ ou de bouton n'est inventé : lorsqu'un libellé n'apparaît pas dans les pages lues, il est classé dans « Non documenté ici ».

**Revalidation ciblée du 2027-01-01 :** les pages officielles [Web Services](https://render.com/docs/web-services) et [Deploying on Render](https://render.com/docs/deploys) ont été reconsultées. Elles confirment l'écoute requise sur `0.0.0.0` et le port par défaut `10000`, ainsi que le fait que les déploiements automatiques suivent la branche liée ; la documentation des déploiements précise que l'exception de zéro-downtime est notamment le service avec disque persistant. Les autres détails d'interface de cette recherche restent des observations datées : vérifier le dashboard réel avant une opération destructive.

## Liste des sources

| Clé | Page primaire (URL canonique) | Rendu Markdown récupéré | Couverture |
| --- | --- | --- | --- |
| S1 | [Web Services](https://render.com/docs/web-services) | https://render.com/docs/web-services.md | Création du service, champs du formulaire, port binding, fonctionnalités |
| S2 | [Docker on Render](https://render.com/docs/docker) | https://render.com/docs/docker.md | `Language: Docker`, `Dockerfile Path`, `Registry Credential`, `Docker Command`, traduction des variables d'environnement en build args, `.dockerignore` |
| S3 | [Deploying on Render](https://render.com/docs/deploys) | https://render.com/docs/deploys.md | Auto-deploys, deploys manuels, étapes de deploy, pre-deploy command, timeouts, filesystem éphémère |
| S4 | [Environment Variables and Secrets](https://render.com/docs/configure-environment-variables) | https://render.com/docs/configure-environment-variables.md | Dashboard Environment, options d'enregistrement, `.env`, Blueprints, secret files |
| S5 | [Default Environment Variables](https://render.com/docs/environment-variables) | https://render.com/docs/environment-variables.md | Variables injectées par Render, `PORT`, disponibilité build/runtime |
| S6 | [One-Off Jobs](https://render.com/docs/one-off-jobs) | https://render.com/docs/one-off-jobs.md | Définition, création par API, snapshot, suivi, arrêt |
| S7 | [Connect your Git Provider to Render](https://render.com/docs/git-provider) | https://render.com/docs/git-provider.md | Connexion GitHub, dépôts liés, prévisualisations de PR |
| S8 | [Blueprint YAML Reference](https://render.com/docs/blueprint-spec) | https://render.com/docs/blueprint-spec.md | `healthCheckPath`, `envVars`, `preDeployCommand`, `rootDir`, `dockerfilePath`, `dockerContext`, `dockerCommand` |
| S9 | [Your First Render Deploy](https://render.com/docs/your-first-deploy) | https://render.com/docs/your-first-deploy.md | `+ New`, champs du formulaire dont **Root Directory**, variables d'environnement au build et au runtime |
| S10 | [Monorepo Support](https://render.com/docs/monorepo-support) | https://render.com/docs/monorepo-support.md | `Root Directory` dans Settings > Build, répertoires relatifs, limites Docker |
| S11 | [Render CLI Reference](https://render.com/docs/cli-reference) | https://render.com/docs/cli-reference.md | `render services delete <serviceID\|serviceName>` |
| S12 | [Render Blueprints (IaC)](https://render.com/docs/infrastructure-as-code) | https://render.com/docs/infrastructure-as-code.md | Suppression d'une ressource gérée par Blueprint |
| S13 | [Deploy a Prebuilt Docker Image](https://render.com/docs/deploying-an-image) | https://render.com/docs/deploying-an-image.md | Tâches de pre-deploy sur une image préconstruite |
| S14 | [Documentation index (`llms.txt`)](https://render.com/llms.txt) | — | Index officiel utilisé pour retrouver les pages liées |
| S15 | [The Render Dashboard](https://render.com/docs/render-dashboard) | https://render.com/docs/render-dashboard.md | Portée de la documentation des actions du tableau de bord |

---

## 1. Étapes documentées pour créer un Web Service depuis un dépôt GitHub avec un Dockerfile

### 1.1 Connecter le fournisseur Git

> « Under *Git Deployment Credentials*, click *Add credential* and select the Git provider you want to connect. » — [S7, Setup](https://render.com/docs/git-provider#setup)

> « After you connect your Git provider to Render, you can deploy services using any repository you have access to. » — [S7](https://render.com/docs/git-provider)

La même connexion est possible depuis le formulaire de création : « If you haven't connected your Git provider yet, you can do so from this form. » — [S9, Connect your repo](https://render.com/docs/your-first-deploy)

### 1.2 Ouvrir la création et choisir la source

> « In the Render Dashboard, click *New > Web Service*: » — [S1, Deploy your own code](https://render.com/docs/web-services#deploy-your-own-code)

> « In the [Render Dashboard](https://dashboard.render.com), click *+ New* in the top-right corner and select *Web Service* or *Static Site*: » — [S9, Connect your repo](https://render.com/docs/your-first-deploy)

Onglet source documenté : « **Tab: Git Provider** — 1. Select *Git Provider*, then connect your Git provider account if you haven't yet. 2. Select a repository from one of your linked provider accounts. » — [S1](https://render.com/docs/web-services#deploy-your-own-code)

> « You can deploy any public or private repo that your account has access to. » — [S1](https://render.com/docs/web-services#deploy-your-own-code)

### 1.3 Champs du formulaire — libellés exacts relevés

Le tableau officiel de la page Web Services, pour l'onglet **Git Provider**, contient exactement ces champs [S1](https://render.com/docs/web-services#deploy-your-own-code) :

| Libellé exact | Définition exacte citée (S1) |
| --- | --- |
| *Name* | « A name to identify your service in the Render Dashboard. Your service's `onrender.com` subdomain also incorporates this name. » |
| *Region* | « The geographic region where your service will run. Your services in the same region can communicate over their shared private network. » |
| *Branch* | « The branch of the repository to use to build your service. » |
| *Language* | « Your app's programming language. The service deploys to a runtime that includes the chosen language's build tools and dependencies. Render natively supports these languages and also provides a Docker runtime for building and running a custom image from a `Dockerfile`. » |
| *Build Command* | « The command for Render to run to build your service from source. » |
| *Start Command* | « The command for Render to run to start your built service. » |

> « Choose a *compute plan* to run your service on: » — [S1](https://render.com/docs/web-services#deploy-your-own-code)

> « Under the *Advanced* section, you can set environment variables and secrets, add a persistent disk, set a health check path, and more. » — [S1](https://render.com/docs/web-services#deploy-your-own-code)

> « Click *Deploy web service*. Render kicks off your service's first build and deploy. » — [S1](https://render.com/docs/web-services#deploy-your-own-code)

Pour un Dockerfile, la page Docker précise les réglages de création [S2, Building from a Dockerfile](https://render.com/docs/docker#building-from-a-dockerfile) :

> « Render can build your service's Docker image based on the Dockerfile in your project repo. To enable this, apply the following settings in the Render Dashboard during service creation: »

1. > « Set the *Language* field to *Docker* (even if your application uses a language listed in the dropdown): »
2. > « If your Dockerfile is *not* in your root directory, specify its path in the *Dockerfile Path* field: »
3. > « If your build process will need to pull any private image dependencies from a container registry (such as Docker Hub), provide a corresponding credential in the *Registry Credential* field under *Advanced*: »
4. > « If Render should run a custom command to start your service instead of using the `CMD` instruction in your Dockerfile (this is uncommon), specify it in the *Docker Command* field under *Advanced*: »

> « Note that you can't customize the command that Render uses to _build_ your image. » — [S2](https://render.com/docs/docker#building-from-a-dockerfile)

> « By default, Render runs the `CMD` defined in your Dockerfile. You can specify a different command in the *Docker Command* field on your service's *Settings* page. » — [S3, Start command / Docker](https://render.com/docs/deploys#start-command)

> « You can't set a build command for services that use Docker. Instead, Render either: Builds a custom image based on your Dockerfile; Pulls a specified image from your container registry. » — [S3, Build command / Docker](https://render.com/docs/deploys#build-command)

**Root Directory** — ce libellé est documenté dans le tutoriel officiel, pas dans le tableau S1 :

> « **Root Directory** — Deploying from a monorepo? Specify the subdirectory that represents your application root. Your build and start commands will run from this directory. » — [S9, Web service fields](https://render.com/docs/your-first-deploy)

> « If you don't set a root directory, Render uses the repository root as the default. » — [S10, Setting a root directory](https://render.com/docs/monorepo-support#setting-a-root-directory)

> « *Docker-based services* can't access files in your repo outside their root directory. » — [S10](https://render.com/docs/monorepo-support#setting-a-root-directory)

**Docker build context** — aucune page lue ne documente un champ de création nommé « Docker build context ». En revanche, deux pages documentent le concept :

> « The path to the service's Docker build context, relative to the service's `rootDir`. Typically used for services in a monorepo. If omitted, Render uses `rootDir`. » — [S8, `dockerContext`](https://render.com/docs/blueprint-spec#dockercontext)

> « Render runs commands and interacts with files relative to your service's root directory. All of the following settings operate relative to the root directory: Build command; Start command; Pre-deploy command; Publish directory; Dockerfile path; Docker build context directory. » — [S10, Root-relative settings](https://render.com/docs/monorepo-support#root-relative-settings)

Voir § « Non documenté ici » pour ce qui manque sur ce point.

**Instance type** — libellé historique, pas un libellé courant du formulaire :

> « Compute plans were previously known as *instance types*. » — [S1, Glossary / compute plan](https://render.com/docs/web-services)

La valeur par défaut documentée dans le Blueprint est : « Render uses `0.5c-512mb` for a new web service, private service, background worker, or cron job. » — [S8, `plan`](https://render.com/docs/blueprint-spec#plan)

**Équivalents `render.yaml` (uniquement les champs demandés)** — [S8](https://render.com/docs/blueprint-spec) :

- `runtime: docker` : « `docker` for services that build an image from a Dockerfile ».
- `rootDir` : « The service's root directory within its repo. … If omitted, Render uses the repo's root directory. »
- `dockerfilePath` : « The path to the service's `Dockerfile`, relative to the service's `rootDir`. … If omitted, Render uses `./Dockerfile`. »
- `dockerContext` : voir citation ci-dessus.
- `healthCheckPath` : « Web services only. The path of the service's health check endpoint. This value always starts with a `/` character. »
- `preDeployCommand` : voir §4.
- `envVars` : « Set names and values for a service's environment variables in the `envVars` field » ; exemples `value`, `generateValue: true`, `sync: false`, `fromDatabase`, `fromService`, `fromGroup`.

> « Every time a deploy is triggered for your service, Render uses BuildKit to generate an updated image based on your repo's Dockerfile. Render stores your images in a private, secure container registry. » — [S2](https://render.com/docs/docker#building-from-a-dockerfile)

---

## 2. Binding de `PORT`

> « *Every Render web service must bind to a port on host `0.0.0.0` to serve HTTP requests.* Render forwards inbound requests to your web service at this port (it is not *directly* reachable via the public internet). » — [S1, Port binding](https://render.com/docs/web-services#port-binding)

> « We recommend binding your HTTP server to the port defined by the `PORT` environment variable. » — [S1](https://render.com/docs/web-services#port-binding)

**Défaut** :

> « The default value of `PORT` is `10000` for all Render web services. You can override this value by setting the environment variable for your service in the Render Dashboard. » — [S1](https://render.com/docs/web-services#port-binding)

**Port différent détecté** :

> « If you bind your HTTP server to a different port, Render is *usually* able to detect and use it. » — [S1](https://render.com/docs/web-services#port-binding)

> « If Render fails to detect a bound port, your web service's deploy fails and displays an error in your logs. » — [S1](https://render.com/docs/web-services#port-binding)

**Ports réservés** : « The following ports are reserved by Render and cannot be used: `18012`, `18013`, `19099`. » — [S1](https://render.com/docs/web-services#port-binding)

**Hôte** : `0.0.0.0` (citation au début de la section). Si plusieurs ports sont liés : « always bind your public HTTP server to the value of the `PORT` environment variable. » — [S1, Binding to multiple ports](https://render.com/docs/web-services#binding-to-multiple-ports)

Côté variables injectées : « `PORT` — For web services, specify the port that your HTTP server binds to. The default port is `10000`. » — [S5, Optional environment variables / All runtimes](https://render.com/docs/environment-variables#port)

---

## 3. Auto-Deploy et deploys manuels

### 3.1 Déclencheurs documentés

> « Configure a service's auto-deploy behavior from its *Settings* page in the Render Dashboard: … Under *Auto-Deploy*, select one of the following: » — [S3, Configuring auto-deploys](https://render.com/docs/deploys#configuring-auto-deploys)

| Option (libellé exact) | Description exacte citée (S3) |
| --- | --- |
| *On Commit* | « Render triggers a deploy as soon as you push or merge a change to your linked branch. This is the default behavior for a new service. » |
| *After CI Checks Pass* | « With each change to your linked branch, Render triggers a deploy *only after* all of your repo's CI checks pass. » |
| *Off* | « Disables auto-deploys for the service. Choose this option if you only want to trigger deploys manually. » |

> « Whenever you push or merge a change to that branch, by default Render automatically rebuilds and redeploys your service. » — [S3, Automatic deploys](https://render.com/docs/deploys#automatic-deploys)

> « *Auto-deploys require a connected Git provider.* Services that use a prebuilt Docker image or a public Git repository URL must be deployed manually. » — [S3](https://render.com/docs/deploys#automatic-deploys)

Équivalent Blueprint : « `autoDeployTrigger` — `commit` … `checksPass` … `off`. … If you omit this field: Render uses `commit` for a new service. » — [S8, `autoDeployTrigger`](https://render.com/docs/blueprint-spec#autodeploytrigger)

Ignorer un commit : « The skip phrase is one of `[skip render]` or `[render skip]`. You can also replace `render` with one of the following: `deploy`, `cd`. » — [S3, Skipping an auto-deploy](https://render.com/docs/deploys#skipping-an-auto-deploy)

### 3.2 Deploys manuels

> « From your service's *Deploys* page in the Render Dashboard, open the *Manual Deploy* dropdown: » — [S3, Manual deploys / Dashboard](https://render.com/docs/deploys#manual-deploys)

Options exactes [S3](https://render.com/docs/deploys#manual-deploys) :

- *Deploy latest commit* : « Deploys the most recent commit on your service's linked branch. »
- *Deploy a specific commit* : « Deploys a specific commit from your service's linked repo. … *This disables automatic deploys for the service.* »
- *Clear build cache & deploy* : « Similar to *Deploy latest commit*, but first clears the service's build cache. »
- *Restart service* : « Deploys the same commit that's *currently* deployed for the service, with the same values for user-defined environment variables. »

Autres méthodes documentées : CLI « Run the Render CLI's `deploys create` command: `render deploys create` » ; deploy hook « Each Render service has a unique deploy hook URL available under *Deploy > Deploy Hook* on its *Settings* page » (GET ou POST) ; API « Send a `POST` request to the Render API's Trigger Deploy endpoint. » — [S3, Manual deploys](https://render.com/docs/deploys#manual-deploys)

> « If you deploy a specific commit with the Render CLI or API, you can disable automatic deploys in the Render Dashboard … » — [S3, Effect on automatic deploys](https://render.com/docs/deploys#effect-on-automatic-deploys)

---

## 4. Pre-Deploy Command

**But** — [S3, Pre-deploy command](https://render.com/docs/deploys#pre-deploy-command) :

> « If defined, the pre-deploy command runs *after* your service's build finishes, but *before* that build is deployed. Recommended for tasks that should always precede a deploy but are *not* tied to building your code, such as: Database migrations; Uploading assets to a CDN. »

**Emplacement dans la séquence** : « trigger → Build command → Pre-deploy command *(Optional)* → Start command → Deploy complete. » — [S3, Deploy steps](https://render.com/docs/deploys#deploy-steps)

**Environnement d'exécution et limites documentées** :

> « The pre-deploy command executes on a separate instance from your running service. » — [S3](https://render.com/docs/deploys#pre-deploy-command)

> « Changes you make to the filesystem are *not* reflected in the deployed service. You do not have access to a service's attached persistent disk (if it has one). » — [S3](https://render.com/docs/deploys#pre-deploy-command)

> « The pre-deploy command is available for paid web services, private services, and background workers. » — [S3](https://render.com/docs/deploys#pre-deploy-command)

> « If you *don't* define a pre-deploy command for a service, Render proceeds directly from the build command to the start command. » — [S3](https://render.com/docs/deploys#pre-deploy-command)

> « *This command consumes pipeline minutes while running.* » — [S3](https://render.com/docs/deploys#pre-deploy-command)

Timeouts documentés : « Build command | 120 minutes ; Pre-deploy command | 30 minutes ; Start command | 15 minutes. » et « If any command fails or times out, the entire deploy fails. Any remaining commands do not run. » — [S3, Deploy steps](https://render.com/docs/deploys#deploy-steps)

**Répertoire de travail** : « Render runs commands and interacts with files relative to your service's root directory. All of the following settings operate relative to the root directory: Build command; Start command; **Pre-deploy command**; Publish directory; Dockerfile path; Docker build context directory. » — [S10, Root-relative settings](https://render.com/docs/monorepo-support#root-relative-settings)

**Champ Blueprint** : « `preDeployCommand` — Available for paid web services, private services, and background workers. If specified, this command runs *after* the service's `buildCommand` but *before* its `startCommand`. Recommended for running database migrations and other pre-deploy tasks. » — [S8, `preDeployCommand`](https://render.com/docs/blueprint-spec#predeploycommand)

**Images Docker préconstruites** : « To run tasks like database migrations or asset uploads before each deploy of your prebuilt image, you can set a pre-deploy command for your service. » — [S13, Running pre-deploy tasks](https://render.com/docs/deploying-an-image#running-pre-deploy-tasks)

**Alternative documentée (commande de démarrage, PAS pre-deploy)** : « here's a *Docker Command* for a Django service that runs database migrations and then starts the web server: `/bin/sh -c python manage.py migrate && gunicorn myapp.wsgi:application --bind 0.0.0.0:10000` » — [S2](https://render.com/docs/docker#building-from-a-dockerfile) ; variante avec `/bin/bash -c` dans [S3](https://render.com/docs/deploys#start-command).

**⚠️ Ce que les documents ne disent PAS** : aucune page lue n'affirme que la pre-deploy command « peut exécuter des migrations avec succès dans une image runtime minimale ». Les docs disent seulement qu'elle est *recommandée* pour les migrations, qu'elle tourne sur une instance séparée, et qu'elle consomme des pipeline minutes. La présence des outils/bination de migration dans l'environnement où tourne la pre-deploy command, ainsi que la compatibilité d'une image minimale pour cette commande, ne sont **pas documentées ici**. Ne pas en déduire que `preDeployCommand` suffira à faire une migration : à vérifier par un test réel avant de s'y fier.

---

## 5. Variables d'environnement

### 5.1 Dashboard

> « 1. In the Render Dashboard, select the service you want to add an environment variable to. 2. Click *Environment* in the left pane. 3. Under *Environment Variables*, click *Edit* if it's shown, then click *Add variable*. … 4. Provide a *Key* and *Value* for each new environment variable. » — [S4, In the Render Dashboard](https://render.com/docs/configure-environment-variables#in-the-render-dashboard)

Options exactes du menu d'enregistrement [S4](https://render.com/docs/configure-environment-variables#in-the-render-dashboard) :

- *Save, rebuild, and deploy* : « Render triggers a new build for your service and deploys it with the new environment variables. »
- *Save and deploy* : « Render deploys your service's *existing* build with the new environment variables. »
- *Save only* : « Render saves the new environment variables *without* triggering a deploy. Your service will not use the new variables until its next deploy. »

Import en masse : « Select *Import from .env* from the *Add variable* dropdown. » — [S4, Adding in bulk from a .env file](https://render.com/docs/configure-environment-variables#adding-in-bulk-from-a-env-file)

> « Environment variable values are always strings. » — [S4, Reading environment variables from code](https://render.com/docs/configure-environment-variables#reading-environment-variables-from-code)

### 5.2 Build et runtime

> « **Environment Variables** — These will be available to your service at both build time and runtime. » — [S9, Web service fields](https://render.com/docs/your-first-deploy)

> « If you set environment variables for a Docker-based service, Render automatically translates those values to Docker build arguments that are available during your image's build process. These values are also available to your service at runtime as standard environment variables. » — [S2, Environment variable translation](https://render.com/docs/docker#environment-variable-translation)

Avertissement associé : « In your Dockerfile, do not reference any build arguments that contain sensitive values (such as passwords or API keys). … use a secret file instead. » — [S2](https://render.com/docs/docker#environment-variable-translation)

> « Render omits files and directories from your build context based on your `.dockerignore` file. » — [S2, Image builds](https://render.com/docs/docker#image-builds)

### 5.3 Variables injectées par défaut par Render

> « Render automatically sets the values of certain environment variables for your service. Unless otherwise noted, these environment variables are available at both build time and runtime. » — [S5, Default Environment Variables](https://render.com/docs/environment-variables)

Liste (all runtimes, extraits avec leur définition exacte) — [S5](https://render.com/docs/environment-variables#all-runtimes) :

| Variable | Définition citée |
| --- | --- |
| `RENDER` | « This value is always `true`. Your code can check this value to detect whether it's running on Render. » |
| `IS_PULL_REQUEST` | « This value is `true` for pull request previews and `false` otherwise. » |
| `RENDER_CPU_COUNT` | « The service's CPU count, based on its compute plan. » |
| `RENDER_DISCOVERY_SERVICE` | « The Render DNS name used to discover all running instances of a scaled service. Has the format `$RENDER_SERVICE_NAME-discovery`. » |
| `RENDER_EXTERNAL_HOSTNAME` | « For a web service or static site, this is the service's `onrender.com` hostname (such as `myapp.onrender.com`). » |
| `RENDER_EXTERNAL_URL` | « For a web service or static site, this is the service's full `onrender.com` URL (such as `https://myapp.onrender.com`). » |
| `RENDER_GIT_BRANCH` | « The Git branch for a service or deploy. » |
| `RENDER_GIT_COMMIT` | « The commit SHA for a service or deploy. » |
| `RENDER_GIT_REPO_SLUG` | « Has the format `$username/$reponame`. » |
| `RENDER_INSTANCE_ID` | « The unique identifier of the current service instance. » |
| `RENDER_SERVICE_ID` | « The service's unique identifier. Used in the Render API. » |
| `RENDER_SERVICE_NAME` | « A unique, human-readable identifier for a service. » |
| `RENDER_SERVICE_TYPE` | « One of `web`, `pserv`, `cron`, `worker`, `static`. » |
| `RENDER_WEB_CONCURRENCY` | « For a web service or private service, this is the recommended number of concurrent web processes for handling requests. … This is only available at runtime. » |
| `WEB_CONCURRENCY` | « For a web service or private service created after December 8th 2025, this defaults to the recommended number of concurrent web processes … This is only available at runtime. » |

> « Other environment variables starting with `RENDER_` might be present in your build and runtime environments. However, variables not listed above are strictly for internal use and might change without warning. » — [S5](https://render.com/docs/environment-variables#all-runtimes)

> « Render does not provide additional environment variables on top of what's listed under All runtimes. » — [S5, Docker](https://render.com/docs/environment-variables#docker)

`PORT` est classé parmi les variables **optionnelles** et non injectées avec une valeur garantie autre que le défaut documenté : « For web services, specify the port that your HTTP server binds to. The default port is `10000`. » — [S5, Optional environment variables](https://render.com/docs/environment-variables#optional-environment-variables)

---

## 6. One-off jobs

> « Sometimes it's useful to spin up a short-lived process to run a specific task, such as asset compilation or a database migration. You can do this on Render by creating a *one-off job*. » — [S6, One-Off Jobs](https://render.com/docs/one-off-jobs)

> « A one-off job uses the same build artifact and configuration as one of your existing Render services (this is the job's *base service*). This means the job can execute any of the base service's defined scripts and access its environment variables. » — [S6](https://render.com/docs/one-off-jobs)

> « A one-off job cannot access its base service's persistent disk (if it has one). » — [S6](https://render.com/docs/one-off-jobs)

Création : « You create a one-off job with Render API's Create job endpoint. … The Create job endpoint requires a `startCommand` parameter, which specifies the command Render will run to start the job. You can optionally specify a `planId` … » — [S6, Running a one-off job](https://render.com/docs/one-off-jobs#running-a-one-off-job). Exemple documenté : `curl --request POST 'https://api.render.com/v1/services/YOUR_SERVICE_ID/jobs' … --data-raw '{ "startCommand": "echo hi" }'`.

Snapshot : « On creation, a one-off job obtains the following values from its base service: The base service's most recent successful build artifact; All of the base service's configured environment variables. A job uses this "snapshot" of the base service for its own execution. If these values later change in the base service, existing jobs are not affected. » — [S6, Build and environment](https://render.com/docs/one-off-jobs#build-and-environment)

Suivi : « In the Render Dashboard, you can view the details of current and past one-off jobs from your base service's *One-Off Jobs* page » ; par API via l'endpoint Retrieve job. — [S6, Tracking job progress](https://render.com/docs/one-off-jobs#tracking-job-progress)

Arrêt : « A one-off job terminates whenever its specified `startCommand` exits. Render automatically deprovisions the job's instance. » ; « If a one-off job hasn't exited after 30 days, Render automatically terminates it. » ; « If you redeploy or suspend the base service of a running one-off job, the job is *not* terminated. » — [S6, Terminating a job](https://render.com/docs/one-off-jobs#terminating-a-job)

Facturation : « While a one-off job is running, it's billed at the per-second rate for its specified compute plan. » — [S6](https://render.com/docs/one-off-jobs)

---

## 7. Adresse client et rate limiting

Complément vérifié le 19 décembre 2026, avec des pages officielles Render et Cloudflare :

- La variable `RENDER` vaut toujours `true` et permet de détecter le runtime ([Default Environment Variables](https://render.com/docs/environment-variables#all-runtimes)).
- Le service Node n'est pas directement accessible depuis Internet : Render transmet les requêtes au port lié ([Web Services](https://render.com/docs/web-services#port-binding)).
- Render indique que tout le trafic public entrant passe par Cloudflare et ses load balancers ([How Render handles DDoS attacks](https://render.com/articles/how-render-handles-ddos-attacks#reading-the-true-client-ip)).
- Cloudflare documente `CF-Connecting-IP` comme l'adresse du client qui se connecte à Cloudflare et recommande cet en-tête à valeur unique plutôt qu'une chaîne `X-Forwarded-For` pour identifier le visiteur. Il précise aussi qu'une entrée `X-Forwarded-For` fournie par l'appelant n'est pas fiable ([Cloudflare HTTP headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/)).

Conséquence pour ce dépôt : en production Render, `src/core/intake-policy.ts` utilise `RENDER=true` et `CF-Connecting-IP`, sans exiger une allowlist d'IPs de proxies dynamiques. Un `X-Forwarded-For` seul n'est pas utilisé dans ce mode. Une variable `TRUSTED_PROXY_IPS` explicite garde la priorité pour un reverse proxy configuré manuellement.

---

## 8. Suppression d'un Web Service et réversibilité

**Méthode documentée dans `render.com/docs` (CLI)** — [S11, `services delete`](https://render.com/docs/cli-reference#services-delete) :

> « `render services delete <serviceID|serviceName>` — Delete a service on Render. »

> « Without `--confirm`, this command previews what would be deleted and makes no changes. Pass `--confirm` to actually delete the service. »

> « The positional argument accepts a service ID (including srv- or crn- IDs) or a name. Name lookup is scoped to your active workspace. If the name matches more than one service, pass the service ID directly. »

Exemples officiels : `render services delete srv-abc123def456ghi789jkl0` (aperçu) et `render services delete srv-abc123def456ghi789jkl0 --confirm` (suppression).

**Nuance documentée pour un service géré par Blueprint** — [S12, Deleting resources](https://render.com/docs/infrastructure-as-code#deleting-resources) :

> « If you delete a Blueprint-managed resource, Render recreates it the next time you sync your Blueprint! »

> « *With one exception, removing a definition from a Blueprint file does not delete the corresponding resource.* Existing resources remain intact. This is a safeguard against accidental deletions … »

> « *Manually deleting a resource does not remove it from your Blueprint.* The next time you sync your Blueprint, Render detects that a defined resource is missing and *recreates* it. »

**Réversibilité** : aucune page lue ne dit qu'une suppression de service est réversible ou irréversible, ni ne donne de délai de récupération. Les seules mentions de « irreversible » trouvées dans le corpus officiel concernent les sandboxes et l'upgrade HIPAA, pas les Web Services. Voir « Non documenté ici ».

---

## Non documenté ici : …

Éléments demandés ou naturels à un rebuild mais **non vérifiés** dans les sources primaires lues — ne pas les présenter comme documentés :

- **Non documenté ici :** un champ de création intitulé « Docker build context » dans le formulaire *New > Web Service*. Les docs documentent seulement `dockerContext` dans `render.yaml` [S8] et l'expression « Docker build context directory » comme réglage relatif au `rootDir` [S10]. Si le tableau de bord affiche un tel champ, son libellé exact et son comportement ne sont pas confirmés par les pages lues.
- **Non documenté ici :** la présence de « Root Directory » dans le *tableau de la page Web Services* [S1] : ce libellé est documenté dans *Your First Render Deploy* [S9] et dans *Monorepo Support* [S10]. Le champ existe donc dans le flux documenté, mais pas dans cette table précise.
- **Non documenté ici :** un champ « instance type » comme libellé actuel : les docs parlent de *compute plan* et indiquent seulement « Compute plans were previously known as instance types » [S1].
- **Non documenté ici :** que la pre-deploy command puisse exécuter des migrations avec succès dans une image runtime minimale ; quels outils/bination sont disponibles dans son environnement ; si le démarrage d'une image minimale suffit pour `python manage.py migrate` via `preDeployCommand`. Les docs recommandent les migrations sans garantir leur exécution dans ce contexte [S3, S8, S13].
- **Non documenté ici :** le fait que la pre-deploy command s'exécute dans l'image construite du service (les docs disent seulement qu'elle tourne « on a separate instance from your running service » et après le build [S3]).
- **Non documenté ici :** la procédure de suppression d'un Web Service **depuis le tableau de bord** (libellé du bouton, menu utilisé, texte de confirmation). Seule la commande CLI est documentée dans `render.com/docs` [S11] ; la page *The Render Dashboard* [S15] ne documente pas cette action (« *Most* dashboard actions are documented in the article for the corresponding feature », mais aucune page correspondante n'a été trouvée).
- **Non documenté ici :** toute affirmation de réversibilité / irréversibilité d'une suppression de service, tout délai de grâce ou restauration après suppression. (Les mentions « irreversible » du corpus concernent uniquement les sandboxes et HIPAA.)
- **Non documenté ici :** un réglage « Health Check Path » dans le formulaire de création autre que la formulation générique « set a health check path » sous *Advanced* [S1] ; le champ `healthCheckPath` est documenté pour `render.yaml` [S8] et la page Health Checks n'a pas été consultée pour les détails du formulaire.
- **Non documenté ici :** que le défaut `PORT=10000` soit injecté comme variable visible dans le dashboard, ou que Render écrase une valeur `PORT` fournie par l'utilisateur : les docs disent seulement que la valeur par défaut est `10000` et qu'on peut la surcharger en définissant la variable [S1, S5].

Ce document ne constitue pas une preuve de déploiement ou de validation runtime des choix décrits dans la section 7.
