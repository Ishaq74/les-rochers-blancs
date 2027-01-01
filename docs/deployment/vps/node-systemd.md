# VPS Linux — Node standalone, systemd et Caddy

Ce guide décrit le mode Node standalone sur un VPS Linux. Les commandes de gestion du serveur, les pare-feu et les écrans du fournisseur dépendent de l'OS et de l'offre retenus ; ne supposez pas que les libellés IONOS Cloud s'appliquent à toutes les offres VPS.

## 1. Préparer le serveur

- Créez un utilisateur de service sans droits administrateur.
- Installez Node.js 24.24.0 (version recommandée par le dépôt ; plage acceptée `>=22.23.4 <25`) et pnpm 12.29.0.
- Préparez PostgreSQL 17 local ou une base distante.
- Installez Caddy ou un autre reverse proxy ; ce guide décrit Caddy.

## 2. Déployer l'artefact Node

```bash
git clone https://github.com/Ishaq74/les-rochers-blancs.git /srv/les-rochers-blancs
cd /srv/les-rochers-blancs
pnpm install --frozen-lockfile
pnpm build
```

Le build sans `ASTRO_ADAPTER=vercel` produit le serveur Node standalone dans `dist/server/entry.mjs`.

## 3. Configurer le runtime et les répertoires

Créez un fichier d'environnement hors du dépôt, par exemple `/etc/les-rochers-blancs.env`, avec au minimum :

```dotenv
DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>:5432/<DB>?sslmode=require
BETTER_AUTH_SECRET=<SECRET_ALEATOIRE_32_CARACTERES_MINIMUM>
SITE_URL=https://<DOMAINE_PUBLIC>
HOST=0.0.0.0
PORT=4321
UPLOADS_DIR=/srv/les-rochers-blancs/storage/uploads
INVOICE_DOCUMENTS_DIR=/srv/les-rochers-blancs/storage/invoices
TRUSTED_PROXY_IPS=127.0.0.1,::1
SMTP_PROVIDER=<NODEMAILER_RESEND_OU_BREVO>
INVOICE_ISSUER_VAT_ID=<IDENTIFIANT_VERIFIE>
INVOICE_ISSUER_SIREN=<SIREN_VERIFIE>
```

Ajoutez les autres variables du fournisseur SMTP et de l'émetteur de facture selon [`.env.example`](../../../.env.example). Ne collez pas de secret dans un ticket ou une commande shell visible.

**Si le VPS est géré par IONOS via Cloud Panel :** le SMTP sortant TCP 25 est bloqué par défaut. Ne supposez pas qu'une règle du firewall local suffit à l'ouvrir. Utilisez le port documenté par le fournisseur SMTP et testez un véritable envoi depuis le serveur. Pour demander le déblocage de 25, IONOS exige un FQDN fixe, un PTR inverse, un SPF et une validation par son support ; voir [la recherche IONOS/SMTP](../../research/platforms/vps/ionos.md#6-smtp-sortant-sur-les-vps-ionos-gérés-dans-cloud-panel--contrôle-du-2027-01-01).

```bash
sudo install -d -o <UTILISATEUR_SERVICE> -g <GROUPE_SERVICE> /srv/les-rochers-blancs/storage/uploads /srv/les-rochers-blancs/storage/invoices
sudo chown root:<GROUPE_SERVICE> /etc/les-rochers-blancs.env
sudo chmod 640 /etc/les-rochers-blancs.env
```

L'identité du service et du groupe doit être remplacée par les valeurs créées sur le VPS.

## 4. Appliquer les migrations

Dans un shell de maintenance, chargez les variables puis lancez les scripts directement :

```bash
set -a
. /etc/les-rochers-blancs.env
set +a

cd /srv/les-rochers-blancs
pnpm exec tsx scripts/db-wait.ts
pnpm exec tsx scripts/db-baseline.ts
pnpm exec drizzle-kit migrate
pnpm exec tsx scripts/db-check.ts
```

Ces commandes utilisent les variables exportées et n'exigent pas de fichier `.env` à la racine du dépôt. Les alias `pnpm db:baseline` et `pnpm db:check` définis dans `package.json` chargent explicitement `.env` ; ils ne conviennent pas tels quels à un `EnvironmentFile` système si aucun `.env` local n'existe. Le baseline ne doit jamais masquer un schéma partiel ou une migration échouée.

## 5. Déclarer le service systemd

Créez une unité adaptée à votre distribution. Exemple à adapter :

```ini
[Unit]
Description=Les Rochers Blancs web application
After=network.target

[Service]
Type=simple
User=<UTILISATEUR_SERVICE>
Group=<GROUPE_SERVICE>
WorkingDirectory=/srv/les-rochers-blancs
EnvironmentFile=/etc/les-rochers-blancs.env
ExecStart=<CHEMIN_ABSOLU_NODE> dist/server/entry.mjs
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Relevez le chemin absolu de Node avec `command -v node` depuis l'environnement qui exécutera le service. Exemple de commandes systemd :

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now les-rochers-blancs
sudo journalctl -u les-rochers-blancs -f
```

## 6. Configurer Caddy

Le [Caddyfile](../../../Caddyfile) consomme `SITE_URL` et `APP_UPSTREAM`. Pour le mode Node hors Compose, définissez :

```dotenv
SITE_URL=https://<DOMAINE_PUBLIC>
APP_UPSTREAM=127.0.0.1:4321
```

Installez le fichier dans l'emplacement lu par le service Caddy, par exemple :

```bash
sudo install -m 644 Caddyfile /etc/caddy/Caddyfile
```

Les variables doivent être disponibles à la fois pour le processus systemd de Caddy et pour sa validation en ligne de commande. L'`EnvironmentFile` de l'application Node n'est pas automatiquement hérité par le service Caddy. Créez un override systemd avec `sudo systemctl edit caddy`, puis ajoutez (en remplaçant le domaine) :

```ini
[Service]
Environment=SITE_URL=https://<DOMAINE_PUBLIC>
Environment=APP_UPSTREAM=127.0.0.1:4321
```

Le `Caddyfile` du dépôt définit un repli `app:4321` pour Compose ; sur un VPS Node/systemd, `APP_UPSTREAM=127.0.0.1:4321` doit donc être défini explicitement. `APP_UPSTREAM` n'est pas une variable applicative de `.env.example`, c'est une variable consommée par Caddy.

Les variables de l'override systemd ne sont pas automatiquement héritées par une commande de validation lancée dans un shell. Validez d'abord le fichier en fournissant explicitement les deux valeurs, puis rechargez le service :

```bash
sudo systemctl daemon-reload
sudo env SITE_URL=https://<DOMAINE_PUBLIC> APP_UPSTREAM=127.0.0.1:4321 caddy validate --config /etc/caddy/Caddyfile
sudo systemctl restart caddy
sudo systemctl status caddy --no-pager
```

Le port applicatif `4321` ne doit pas être exposé au public si Caddy est le seul reverse proxy ; ouvrez publiquement les ports nécessaires au SSH et au trafic web selon votre politique réseau.

## 7. Contrôles sur l'hôte réel

```bash
curl -fsS https://<DOMAINE_PUBLIC>/api/health
curl -sSI https://<DOMAINE_PUBLIC>/api/health
```

Vérifiez séparément le DNS, le certificat TLS, les en-têtes HTTP, les journaux systemd, l'envoi réel d'email, les uploads et la persistance des documents après redémarrage. La CI valide la syntaxe du Caddyfile mais ne prouve pas qu'un VPS réel est configuré correctement.

Voir aussi [Configuration commune](../shared/configuration.md), [Migrations](../shared/database-and-migrations.md), [Stockage persistant](../shared/persistent-storage.md) et [Vérification](../verification.md).