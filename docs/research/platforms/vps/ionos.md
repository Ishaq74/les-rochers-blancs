> Déplacé depuis `docs/research/vps-ionos-primary.md` lors de la réorganisation documentaire. Le contenu de recherche est conservé ; vérifier la date et les sources avant toute réutilisation opérationnelle.

# Déployer le build Node standalone sur un VPS IONOS — sources primaires

Date de recherche initiale : 2026-12-18 ; complément ciblé VPS/SMTP : 2027-01-01. Périmètre : **recherche uniquement** — aucun autre fichier modifié, aucun commit. Sources autorisées : `docs.ionos.com`/`ionos.com`, `nodejs.org`, `pnpm.io`, `freedesktop.org`/`systemd.io`, et les fichiers de ce dépôt. Aucun blog ni tutoriel tiers. Chaque affirmation est rattachée à une URL exacte et, quand c'est possible, à la phrase exacte publiée. Les libellés d'interface non vus dans les pages lues sont classés dans « Non documenté ici ».

## Sources consultées

| # | URL | Sujet |
|---|---|---|
| I1 | https://docs.ionos.com/cloud/compute-services/compute-engine/how-tos/connect-vm-via-ssh | Workflow de connexion SSH |
| I2 | https://docs.ionos.com/cloud/security/ssh-key-manager/connect-via-ssh/generate-ssh-key | Génération de clé SSH |
| I3 | https://docs.ionos.com/cloud/security/ssh-key-manager/connect-via-ssh/manage-ssh-keys | Stockage des clés dans le DCD |
| I4 | https://docs.ionos.com/cloud/security/ssh-key-manager/connect-via-ssh/associate-ssh-key-vm | Association clé ↔ VM |
| I5 | https://docs.ionos.com/cloud/compute-services/compute-engine/how-tos/set-up-vcpu | Création d'un serveur vCPU |
| I6 | https://docs.ionos.com/cli-ionosctl/subcommands/compute-engine/server/create | `ionosctl compute server create` |
| I7 | https://docs.ionos.com/cloud/network-services/vdc-networking/how-tos/firewall | Firewall NIC |
| I8 | https://docs.ionos.com/cloud/network-services/vdc-networking/firewall/how-tos/create-firewall-rule | Champs exacts d'une règle firewall |
| I9 | https://docs.ionos.com/cli-ionosctl/subcommands/compute-engine/firewallrule/create | `ionosctl compute firewallrule create` |
| I10 | https://docs.ionos.com/cloud/support/general-information/service-catalog | DCD, VDC, firewall, SSH Key Support |
| I11 | https://docs.ionos.com/cloud/security-safeguards/best-practice-guideline/best-practice-cloud-server-security-products | Bonnes pratiques SSH/firewall |
| N1 | https://nodejs.org/en/learn/getting-started/how-to-install-nodejs | Installation, `nvm` |
| N2 | https://nodejs.org/learn/getting-started/node-version-managers | Gestionnaires de version |
| N3 | https://nodejs.org/en/download/archive/current | Binaires Linux (archive) |
| N4 | https://nodejs.org/docs/v22.11.0/api/corepack.html | `corepack enable`, `packageManager`, pnpm |
| N5 | https://nodejs.org/docs/latest-v24.x/api/corepack.html | Avertissement Corepack ≥ v25 |
| N6 | https://nodejs.org/download/release/v18.20.8/docs/api/corepack.html | `corepack prepare pnpm@latest --activate` |
| P1 | https://pnpm.io/installation | Installation pnpm (v11/v12), `PNPM_VERSION` |
| P2 | https://pnpm.io/13.x/installation | pnpm 12 natif, compatibilité Node |
| P3 | https://pnpm.io/10.x/installation | `corepack enable pnpm` |
| P4 | https://pnpm.io/13.x/continuous-integration | Réserve sur Corepack |
| S1 | https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html | `ExecStart=`, `Restart=` |
| S2 | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec | `WorkingDirectory=`, `Environment=` |
| S3 | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | `journalctl`, `-u/--unit=`, `-f/--follow` |
| I12 | https://www.ionos.com/help/server-cloud-infrastructure/first-steps-vps/vps-getting-started/ | Valeurs par défaut du VPS Linux géré dans le Cloud Panel, ports entrants et SMTP sortant |
| I13 | https://www.ionos.com/help/server-cloud-infrastructure/firewall-policies/unblocking-port-25-for-sending-emails/ | Conditions et demande de déblocage SMTP sortant TCP 25 pour VPS/Cloud Panel |

## 1. Ce que IONOS documente pour l'accès à un serveur

⚠️ **Périmètre des pages lues** : `docs.ionos.com` y décrit les serveurs **IONOS Cloud** (`Compute Engine`/`VDC`) pilotés par le **Data Center Designer (DCD)**, pas un panneau « VPS » d'entrée de gamme distinct. I10 : « provides the customer with access to a personalized web application called the "Data Center Designer" (DCD) » ; le DCD permet « Creating and managing SSH keys » et « Creating and managing private and public LANs, including firewall setups ». Les libellés ci-dessous sont ceux du DCD/Ionos Cloud, **pas** ceux d'un éventuel panneau VPS grand public (voir « Non documenté ici »).

### Clés SSH

- I1 : « You can connect to the VM through Secure Shell (SSH) Keys in the following ways: 1. Generate an SSH Key … 2. Store the Default SSH Key … 3. Attach a Linux Storage Image … 4. Establish Connection ».
- I2 : « To generate SSH keys, ensure that you have `ssh-keygen` command-line tool installed. » ; « The public key is saved in the `id_rsa.pub` file. Remember to upload this key to your DCD account. »
- I3 (emplacement exact des réglages) : « In the DCD, go to **Menu** > **Security** > **SSH Key Manager**. » ; « In the **SSH Keys**, select **Add Key**. » ; « Enter a **Name** and click **Add**. » ; « Select the **Default** checkbox to have the SSH key pre-selected when configuring SSH access. » ; « Click **Save** to save the key. » ; note : « The DCD does not validate the syntax or format of the keys. »
- I10 : « In DCD, it is possible to store up to 100 public SSH keys for later re-use. It is possible to mark individual SSH keys as "default" » ; « In Cloud API, it is only possible to add SSH keys ad-hoc. The SSH key store can't be accessed in this manner. »
- I4 (association) : « In the DCD, go to **Virtual Data Centers** and select your VDC. » ; « In **Create New Attached Storage**, configure the storage and select **Linux Images** for the **Image** setting. » ; « For the **SSH Keys** setting, select from the list of SSH keys stored in the SSH Key Manager. » ; « Note: The option to associate SSH keys with the VM is only available when selecting a public Linux image. »
- I11 : « While logging in via SSH key is the recommended way of accessing the VM, it is advisable to configure at least one user with a username and password, as your VM might not be accessible via the network. You need to access the VM through a remote console. »

### Création d'un serveur

- I5 : « To create a new vCPU Server via the DCD, follow these steps: 1. In the DCD, go to **Menu** > **Virtual Data Centers**. » ; « **SSH Keys:** Select the premade SSH Key. You must first have a key stored in the SSH Key Manager. » ; « **Ad-hoc Key:** Copy and paste the public part of your SSH key into this field. » ; « Select the storage volume from which the vCPU is to boot by clicking on BOOT or Make Boot Device. »
- I6 (CLI) : « When you boot from a PUBLIC image you must also set `--password` or `--ssh-key-paths` so you can log in; PRIVATE images (which already contain credentials) need neither. » Exemple documenté : `ionosctl compute server create --datacenter-id DATACENTER_ID --name db-01 --cores 4 --ram 8GB --cpu-family INTEL_SKYLAKE --image-id IMAGE_ID --ssh-key-paths ~/.ssh/id_rsa.pub --wait`.
- API (I10, https://docs.ionos.com/cloud/api-reference/cloud-api-v6/servers/create-a-server) : « Public SSH keys are set on the image as authorized keys for appropriate SSH login to the instance using the corresponding private key. This field may only be set in creation requests. »

### Règles firewall et emplacement des réglages

- I7 : « IONOS CLOUD NIC-based Firewall: manage NIC-level firewall rules for VDC resources » ; « Activate and configure a Firewall for each Network Interface Card (NIC) to better protect your servers from attacks. » ; « We recommend using Network Security Groups (NSGs) for centralized and fine-grained firewall management in Virtual Data Centers (VDCs). »
- I8 (chemin et libellés exacts) : « In the DCD, go to **Menu** > **Virtual Data Centers**. » ; « In the Workspace, select a Virtual Machine with a NIC. » ; « From the Inspector pane, open the **Network** tab. » ; « Click **Manage Rules**. » ; « Click **Create Firewall Rule** and choose from the following type of Firewall rules ...: TCP Rule, UDP Rule, ICMP Rule, ICMPv6 Rule, VRRP Rule, GRE Rule, AH Rule, ESP Rule, Any Protocol ». Champs listés : « **Name**, **Direction** (Ingress/Egress), **Source MAC**, **Source IP/CIDR**, **Destination IP/CIDR**, **Port Range Start**, **Port Range End**, **ICMP Type**, **ICMP Code**, **IP Version** » ; « Click **Save** to confirm creating a Firewall rule. » ; modèles : « **Rules from Template**. The **Generic Webserver**, **Mailserver**, **Remote Access Linux**, and **Remote Access Windows** are the types of Firewall rules you can add from the existing rules template. »
- I9 (sémantique) : « A rule WHITELISTS a slice of traffic: while the NIC's firewall is active, traffic is only allowed if a rule matches it (default-deny). » ; exemple : `# Allow inbound SSH (TCP port 22) from any source` / `ionosctl compute firewallrule create --datacenter-id ... --protocol TCP --direction INGRESS --port-range-start 22 --port-range-end 22 --name "Allow SSH"`.
- I11 : « Define strict rules to allow only necessary connections and protocols, blocking all others by default. » ; « IONOS Cloud allows the configuration of firewall rules on each NIC individually. »

## 2. Node.js et pnpm — installation d'une version précise et activation de pnpm

- N1 : « nvm is a popular way to run Node.js. It allows you to easily switch the Node.js version, and install new versions to try and easily rollback if something breaks. » ; « Other package managers for macOS, Linux, and Windows are listed in https://nodejs.org/download/package-manager/. »
- N2 : gestionnaires listés officiellement : `asdf`, `fnm`, `mise`, `n`, `nave`, `nvm` (« an OpenJS project »), `nvs`, `volta`.
- N3 : l'archive publie des binaires Linux, p. ex. `node-v26.15.0-linux-x64.tar.xz` (table « Binary Downloads »). Les pages N1–N3 **ne donnent pas** de commande `nvm install …` (voir « Non documenté ici »).
- N4 : « Due to its experimental status, Corepack currently needs to be explicitly enabled to have any effect. To do that, run `corepack enable`, which will set up the symlinks in your environment next to the `node` binary (and overwrite the existing symlinks if necessary). » ; « The Corepack proxies will find the closest `package.json` file in your current directory hierarchy to extract its `"packageManager"` property. » ; « Supported package managers: pnpm → `pnpm`, `pnpx` » ; « `corepack install --global pnpm@*` ».
- N5 (important pour ce dépôt) : « **Corepack will no longer be distributed starting with Node.js v25.** Users currently depending on the bundled `corepack` executable from Node.js can switch to using the userland-provided corepack module. »
- N6 (forme historique, identique à celle du Dockerfile du dépôt) : « corepack prepare pnpm@latest --activate ».
- P1 : « If you don't use the standalone script or `@pnpm/exe` to install pnpm, then you need to have Node.js (at least v22) to be installed on your system. » ; « On POSIX systems: `curl -fsSL https://get.pnpm.io/install.sh | sh -` » (variante `wget -qO- … | sh -`) ; « **Installing a specific version** — Before running the install script, you may optionally set an env variable `PNPM_VERSION` to install a specific version of pnpm: `curl -fsSL https://get.pnpm.io/install.sh | env PNPM_VERSION=<version> sh -` » ; « `npx get-pnpm` » ; « Node.js 22.13 or newer is needed to run this installer, but not to run pnpm afterwards. » ; compatibilité : Node.js 24 → pnpm 10 ✔ / 11 ✔ / 12 ✔.
- P2 : « pnpm 12 is a native executable and does not require Node.js after it is installed. » ; « pnpm 12 is the current release line. » ; « pnpm self-update ».
- P3 : « Due to an issue with outdated signatures in Corepack, Corepack should be updated to its latest version first: `npm install --global corepack@latest` » ; « Since v16.13, Node.js is shipping Corepack … so you need to enable it by running: `corepack enable pnpm` » ; « You can pin the version of pnpm used on your project … `corepack use pnpm@latest-10` ».
- P4 (réserve officielle, à ne pas ignorer) : « **Note** — Do not use Corepack. It runs pnpm through a Node.js shim on every call. »

## 3. systemd — noms de directives exacts uniquement

- `ExecStart=` (S1) : « Commands that are executed when this service is started. » ; « Unless `Type=` is `oneshot`, exactly one command must be given. »
- `WorkingDirectory=` (S2) : « Takes a directory path relative to the service's root directory specified by `RootDirectory=`, or the special value " ~ ". Sets the working directory for executed processes. »
- `Environment=` (S2) : « Sets environment variables for executed processes. » ; exemple : `Environment="VAR1=word1 word2" VAR2=word3 "VAR3=$word 5 6"`. Variante documentée : `EnvironmentFile=` (S2 : « overrides `$PATH` if `$PATH` is not supplied by the user through `Environment=`, `EnvironmentFile=` or `PassEnvironment=` »).
- `Restart=` (S1) : « Configures whether the service shall be restarted when the service process exits, is killed, or a timeout is reached. » ; « Takes one of `no`, `on-success`, `on-failure`, `on-abnormal`, `on-watchdog`, `on-abort`, or `always`. » ; « Setting this to `on-failure` is the recommended choice for long-running services, in order to increase reliability by attempting automatic recovery from errors. » ; associé : `RestartSec=` (« Configures the time to sleep before restarting a service (as configured with `Restart=`). »).
- `journalctl` (S3) : « journalctl is used to print the log entries stored in the journal by systemd-journald.service … » ; `-u`, `--unit=UNIT|PATTERN` : « Show messages for the specified systemd unit UNIT (such as a service unit) » ; `-f`, `--follow` : « Show only the most recent journal entries, and continuously print new entries as they are appended to the journal, until Ctrl-C is hit » ; exemple officiel : `journalctl -f -u apache`.

## 4. Ce que le dépôt exige réellement au runtime

Fichiers : `package.json`, `Dockerfile`, `.env.example`, `astro.config.mjs`, `src/core/deployment-config.ts`, `src/core/uploads.ts`, `src/modules/gallery/domain/default-media.ts`, `docker-compose.yml`, `src/pages/api/health.ts`.

- Versions : `package.json` → `"packageManager": "pnpm@12.29.0"`, `"engines": { "node": ">=22.23.4 <25" }`. `Dockerfile` → `FROM node:24.24.0-alpine`, `RUN corepack enable && corepack prepare pnpm@12.29.0 --activate`.
- Commande de démarrage : `package.json` → `"start": "node dist/server/entry.mjs"` ; `Dockerfile` → `CMD ["node", "dist/server/entry.mjs"]`.
- Build : `astro.config.mjs` → `node({ mode: 'standalone' })`, `outDir: 'dist'`, `server: { port: 4321, host: true }` ; `pnpm build` (`Dockerfile`).
- Hôte/port : `Dockerfile` → `ENV HOST=0.0.0.0`, `ENV PORT=4321`, `EXPOSE 4321`. `.env.example` donne `HOST=0.0.0.0`, `PORT=4321` comme valeurs par défaut commentées.
- Variables requises (`.env.example`, `src/env.d.ts`, `src/core/deployment-config.ts`) :
  - `DATABASE_URL` — obligatoire, `postgresql://…` (`.env.example` : `?sslmode=require` en production/managé).
  - `BETTER_AUTH_SECRET` — « at least 32 random characters ».
  - `SITE_URL` — origine publique absolue, http(s), sans identifiants ni chemin ; en production `https` obligatoire sauf localhost. Alias déprécié : `BETTER_AUTH_URL` lu seulement si `SITE_URL` absent.
  - `NODE_ENV=production` (image Docker), `PGSSLMODE` (optionnel), `PUBLIC_ORIGIN` (fallback SSR optionnel), `ALLOW_LEGACY_UPLOAD_FALLBACK`, `UPLOADS_DIR`.
  - SMTP/email : `SMTP_PROVIDER` (NODEMAILER|RESEND|BREVO|LOG ; LOG n'envoie rien), `SMTP_FROM_EMAIL`, `CONTACT_EMAIL`, etc. Le dépôt précise : l'app démarre sans SMTP, mais en production « email verification is nevertheless REQUIRED ».
- TLS base (`src/core/deployment-config.ts`) : priorité `sslmode` dans `DATABASE_URL` > `PGSSLMODE` > défaut (désactivé pour `db`/loopback, `require` pour hôte distant en production) ; « Any other value is rejected at startup. »
- Uploads : `src/core/uploads.ts` → `process.env.UPLOADS_DIR ?? import.meta.env.UPLOADS_DIR ?? 'storage/uploads'`, résolu avec `resolve(process.cwd(), …)` ; `Dockerfile` → `ENV UPLOADS_DIR=/app/storage/uploads`, `RUN mkdir -p /app/storage/uploads && chown -R app:app /app/storage`, `USER app` ; `docker-compose.yml` monte `uploads_data:/app/storage/uploads`. Repli `public/uploads` uniquement si `UPLOADS_DIR` absent ou `ALLOW_LEGACY_UPLOAD_FALLBACK=true`.
- Médias par défaut : `src/modules/gallery/domain/default-media.ts` → chemins statiques `/images/fallback/*.jpg`, `/images/partners/*.webp` (aucune variable d'environnement).
- Santé : `src/pages/api/health.ts` → `GET /api/health`, `SELECT 1`, `200 {"status":"ok"}` sinon `503 {"status":"error","message":"Database unreachable"}` ; `Dockerfile` : `HEALTHCHECK … wget -qO- http://localhost:4321/api/health`.

## 5. Base de données et ce qui doit remplacer les réglages Render

- Moteur : **PostgreSQL**. `package.json` → `postgres`: `^4.3.0`, `drizzle-orm`: `^0.45.4` ; `drizzle.config.ts` → `dialect: 'postgresql'`, `out: './drizzle'`, `dbCredentials: { url }` avec `DATABASE_URL` obligatoire.
- Faits Render relevés dans le dépôt uniquement :
  - `docs/operations/guides/deployer-sur-render.md` : « Le dépôt ne contient pas de `render.yaml`. L'image est construite depuis `Dockerfile`. » ; « Définissez `DATABASE_URL` avec `?sslmode=require` dans les variables Render. » ; « Définissez l'origine publique dans `.env.render` avec `BETTER_AUTH_URL`, sans `SITE_URL`. » ; séquence : `pnpm db:wait`, `pnpm db:baseline`, `pnpm db:migrate`, puis `pnpm db:check` et `/api/health`.
  - `docs/deployment/RENDER-DE-A-Z.md` : « Render n'injecte pas automatiquement `DATABASE_URL`. Tu dois la définir toi-même dans le service. » ; une base Render a « une URL interne » et « une URL externe », menu *Connect* ; « Connexions externes : toujours chiffrées, `sslmode=disable` est rejeté, utilise `sslmode=require`. » ; connexions internes : certificats auto-signés, `verify-ca`/`verify-full` non supportés ; health check réussi si « 2xx ou 3xx en moins de 5 secondes » ; `.env.render` est « un fichier local, ignoré par Git et exclu du build Docker ».
  - Le guide note aussi : « Notre image `runtime` ne contient ni `drizzle/`, ni `drizzle-kit`, ni `drizzle.config.ts`. »
- À remplacer sur un VPS (conséquences directes des faits ci-dessus, pas d'invention d'interface) :
  1. **`DATABASE_URL`** : chaîne Render (interne/externe, `?sslmode=require`) → chaîne vers le PostgreSQL choisi sur le VPS ; conserver la règle de résolution TLS du dépôt.
  2. **`SITE_URL` / `BETTER_AUTH_URL`** : origine Render (`*.onrender.com` ou domaine personnalisé) → origine publique du VPS ; en production, `https` obligatoire (sauf localhost), pas de chemin ni d'identifiants.
  3. **SSL** : le chiffrement « géré » par Render disparaît ; le dépôt exige `?sslmode=require` ou `PGSSLMODE=require` pour un hôte distant en production. La terminaison TLS HTTP (certificat/reverse proxy) n'est pas documentée par les sources IONOS lues.
  4. **Service Postgres** : la base managée Render doit être remplacée par un PostgreSQL installé/administré sur le VPS (ou externe) ; les migrations du dépôt restent `pnpm db:wait && pnpm db:baseline && pnpm db:migrate` puis `pnpm db:check`.
  5. **Stockage des uploads** : le volume `uploads_data` de Docker Compose doit être remplacé par un répertoire persistant du VPS ; le dépôt attend `UPLOADS_DIR` (image : `/app/storage/uploads`) et un utilisateur non-root propriétaire du dossier.


## 6. SMTP sortant sur les VPS IONOS gérés dans Cloud Panel — contrôle du 2027-01-01

Le guide officiel IONOS « VPS: Getting started » indique que les VPS Linux gérés dans Cloud Panel ont par défaut un firewall externe pour les connexions entrantes et que **le SMTP sortant sur TCP 25 est bloqué par défaut**. Ce point concerne le produit IONOS décrit par cette page ; il ne doit pas être généralisé à tous les hébergeurs ni à toutes les offres IONOS qui ne relèvent pas de Cloud Panel [I12].

La page IONOS dédiée au déblocage précise que cette restriction est pilotée au niveau du réseau IONOS : ajouter une règle locale dans le firewall ne suffit pas. Pour demander l'ouverture, IONOS exige un nom de domaine fixe valide (FQDN), un enregistrement DNS inverse PTR et un enregistrement SPF, puis une demande auprès du support client par téléphone [I13].

**Conséquence opérationnelle** : ne pas configurer l'application en supposant que le port 25 sortant est disponible sur un VPS IONOS. Utiliser le port et le mode TLS documentés par le fournisseur SMTP choisi, puis tester un véritable envoi depuis l'hôte. Une éventuelle demande d'ouverture du port 25 doit suivre les prérequis IONOS et être confirmée par le support ; elle ne se résout pas par une simple règle de firewall. Les sources IONOS consultées ne précisent pas la disponibilité universelle des ports alternatifs 465/587 : vérifier le fournisseur SMTP et l'offre réelle.

## Non documenté ici

- **Libellés/boutons exacts d'un produit « VPS » IONOS grand public** : les pages I1–I11 décrivent IONOS Cloud (DCD/Compute Engine/VDC). Aucune page officielle consultée ne donne le nom d'un bouton « VPS », du panneau de création VPS grand public, ni de son menu d'IP publique. Ne pas inventer ces libellés.
- **Nom/version d'image OS, taille/plan, prix, zone** à choisir pour ce dépôt : non documenté par les sources lues (I5–I6 parlent de types ENTERPRISE/VCPU/CUBE/GPU, sans prescrire de choix pour cette app).
- **Ouverture du port applicatif 4321** : I8/I9 documentent des champs génériques (`Port Range Start`, `Port Range End`) et l'exemple SSH port 22 ; la valeur `4321` vient du dépôt (`Dockerfile`, `astro.config.mjs`), pas d'IONOS.
- **`nvm install <version>` / commandes exactes de gestion de version** : N1–N3 recommandent `nvm`/les gestionnaires et renvoient vers `github.com/nvm-sh/nvm`, hors sources autorisées ; la syntaxe exacte n'est donc pas citée ici.
- **Installation de PostgreSQL sur le VPS IONOS, reverse proxy (Caddy/nginx) et certificat HTTPS** : aucun texte officiel lu ne la documente. Le dépôt mentionne un `Caddyfile` à valider sur l'hôte de prod (`docs/deployment/RENDER-DE-A-Z.md` étape 11) mais ne fournit pas de procédure IONOS.
- **Chemin d'installation de l'unité systemd, `systemctl daemon-reload`/`enable`** : non documenté dans S1–S3 (ces pages couvrent les directives et `journalctl`, pas la procédure de déploiement d'unité).
- **`pnpm@12.29.0` précisément** : le pin vient de `package.json` et du `Dockerfile`, pas d'une page pnpm.io (P1 donne `PNPM_VERSION=<version>`, P3 `corepack use pnpm@…`). Ce dépôt utilise Corepack alors que P4 déconseille Corepack en CI : l'arbitrage est à faire, non tranché par les sources.
