> **Archive historique — 29 décembre 2026.** Copie exacte du contenu de `docs/operations/guides/deployer-sur-vps-ionos.md` sur `main` au commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`. Ce document conserve les informations de l'ancienne version, mais ne constitue pas un guide courant. Pour les instructions actuelles, revenir à l'index de [documentation](../README.md) et aux [parcours de déploiement](../deployment/README.md).

---

# Déployer sur un VPS IONOS

## Résultat

Le build Node standalone tourne sous systemd sur un serveur IONOS. La base, les variables et le dossier d'upload sont configurés hors de l'image.

## Ce que ça suppose

Aucune section Learn n'est requise pour commencer. Les concepts sont liés au fil des étapes : [Cible de build](../learn.md#cible-de-build), [Configuration du runtime](../learn.md#configuration-du-runtime), [Supervision d'un serveur](../learn.md#supervision-dun-serveur), [Stockage persistant](../learn.md#stockage-persistant), [Migration Drizzle](../learn.md#migration-drizzle), [Santé et observation](../learn.md#sante-et-observation) et [Origine publique](../learn.md#origine-publique).

⚠️ Les pages officielles IONOS consultées décrivent **IONOS Cloud** (Data Center Designer, Compute Engine, VDC). Elles ne donnent pas les libellés d'un panneau « VPS » grand public. Ce guide n'invente aucun bouton : les états non documentés sont signalés et renvoient à [vps-ionos-primary.md](../../research/vps-ionos-primary.md).

## Étapes

1. **Préparer l'accès SSH.** IONOS documente `ssh-keygen` et le stockage de la clé publique dans le DCD via **Menu > Security > SSH Key Manager**, **Add Key**, puis **Save**. La création d'un serveur se fait dans **Menu > Virtual Data Centers**, avec la clé préenregistrée. Voir [Configuration du runtime](../learn.md#configuration-du-runtime).

   ```text
   ssh-keygen
   # La clé publique est id_rsa.pub (source IONOS I2).
   ```

2. **Installer Node et pnpm.** Le dépôt exige Node `>=22.23.4 <25` et pnpm `12.29.0`. Node recommande un gestionnaire de version (`nvm` notamment), mais la syntaxe exacte d'installation n'est pas publiée dans les pages officielles consultées. pnpm documente l'installation d'une version précise avec `PNPM_VERSION`.

   ```text
   curl -fsSL https://get.pnpm.io/install.sh | env PNPM_VERSION=12.29.0 sh -
   node --version
   pnpm --version
   ```

   La documentation Node avertit que Corepack ne sera plus distribué à partir de Node 25 ; le dépôt reste borné sous 25.

3. **Déployer le code et construire l'artefact Node.** Sans [`ASTRO_ADAPTER`](../reference/ASTRO_ADAPTER.md), le build produit `dist/server/entry.mjs` — la cible VPS. Voir [Cible de build](../learn.md#cible-de-build).

   ```text
   git clone <DEPOT> /srv/les-rochers-blancs
   cd /srv/les-rochers-blancs
   pnpm install --frozen-lockfile
   pnpm build
   ```

4. **Fournir les variables au runtime.** Le serveur lit [`DATABASE_URL`](../reference/DATABASE_URL.md), [`SITE_URL`](../reference/SITE_URL.md) et la clé [`BETTER_AUTH_SECRET`](../reference/BETTER_AUTH_SECRET.md) à l'exécution. Le port et l'hôte d'écoute ont leur foyer dans [`PORT`](../reference/PORT.md) et [`HOST`](../reference/HOST.md). Le dossier d'upload est [`UPLOADS_DIR`](../reference/UPLOADS_DIR.md).

   ```text
   DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>:5432/<DB>?sslmode=require
   BETTER_AUTH_SECRET=<SECRET_AU_MOINS_32_CARACTERES>
   SITE_URL=https://<DOMAINE_PUBLIC>
   HOST=0.0.0.0
   PORT=4321
   UPLOADS_DIR=/srv/les-rochers-blancs/uploads
   INVOICE_DOCUMENTS_DIR=/srv/les-rochers-blancs/invoices
   TRUSTED_PROXY_IPS=127.0.0.1,::1
   APP_UPSTREAM=127.0.0.1:4321
   INVOICE_ISSUER_VAT_ID=<VAT_ID>
   INVOICE_ISSUER_SIREN=<SIREN>
   SMTP_PROVIDER=<NODEMAILER_RESEND_OU_BREVO>
   ```

   En production, [`SITE_URL`](../reference/SITE_URL.md) doit être en `https`, sans chemin ni identifiants. Pour une base distante, `?sslmode=require` est exigé. Le SMTP réel reste obligatoire pour les flux d'email ; renseigne toutes les clés du provider choisi dans `.env.example`. `TRUSTED_PROXY_IPS` ne vaut que si Caddy et Node tournent sur le même hôte ; avec Docker Compose, l'allowlist du réseau interne est déjà configurée. Crée les deux dossiers de stockage avec les droits du service avant le démarrage.

5. **Appliquer les migrations.** La séquence est celle du dépôt ; elle s'exécute avant le démarrage du service. Voir [Migration Drizzle](../learn.md#migration-drizzle).

   ```text
   pnpm db:wait && pnpm db:baseline && pnpm db:migrate
   pnpm db:check
   ```

6. **Créer l'unité systemd.** Les directives `ExecStart=`, `WorkingDirectory=`, `EnvironmentFile=`, `Restart=` et `RestartSec=` sont documentées par systemd. Le chemin absolu de `node` est à relever avec `command -v node`. Voir [Supervision d'un serveur](../learn.md#supervision-dun-serveur).

   ```ini
   [Service]
   WorkingDirectory=/srv/les-rochers-blancs
   EnvironmentFile=/etc/les-rochers-blancs.env
   ExecStart=<CHEMIN_ABSOLU_NODE> dist/server/entry.mjs
   Restart=on-failure
   RestartSec=5
   ```

   ```text
   systemctl daemon-reload
   systemctl enable --now les-rochers-blancs
   journalctl -f -u les-rochers-blancs
   ```

   `Restart=on-failure` est le choix recommandé par systemd pour un service de longue durée.

7. **Ouvrir le réseau et terminer le TLS.** IONOS documente, dans le DCD, **Menu > Virtual Data Centers** → onglet **Network** → **Manage Rules** → **Create Firewall Rule**, avec les champs **Name**, **Direction**, **Port Range Start** et **Port Range End**. Une règle est whitelist : le trafic est refusé par défaut. Les valeurs `22`, `80` et `443` sont à ouvrir selon ton architecture ; la valeur `4321` vient du dépôt, pas d'IONOS. La terminaison TLS n'est pas documentée par les sources IONOS lues. Le `Caddyfile` utilise `APP_UPSTREAM=127.0.0.1:4321` hors Compose ; valide-le avec [`SITE_URL`](../reference/SITE_URL.md) et `APP_UPSTREAM` chargés, puis contrôle les en-têtes publics selon le [README](../../../README.md).

## Résultat complet

```text
# Accès et outillage
ssh-keygen                                  # clé stockée dans le DCD IONOS
curl -fsSL https://get.pnpm.io/install.sh | env PNPM_VERSION=12.29.0 sh -

# Code et build
git clone <DEPOT> /srv/les-rochers-blancs
cd /srv/les-rochers-blancs
pnpm install --frozen-lockfile
pnpm build

# Base et service
pnpm db:wait && pnpm db:baseline && pnpm db:migrate
systemctl daemon-reload
systemctl enable --now les-rochers-blancs
journalctl -f -u les-rochers-blancs

# Contrôle public
curl -I https://<DOMAINE_PUBLIC>/api/health
```

Le service redémarre seul après une panne. Les fichiers restent dans [`UPLOADS_DIR`](../reference/UPLOADS_DIR.md) ; la base reste dans le PostgreSQL choisi. Les libellés d'interface non documentés sont listés dans [vps-ionos-primary.md](../../research/vps-ionos-primary.md).
