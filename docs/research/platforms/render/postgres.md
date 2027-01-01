> Déplacé depuis `docs/research/render-postgres-primary.md` lors de la réorganisation documentaire. Le contenu de recherche est conservé ; vérifier la date et les sources avant toute réutilisation opérationnelle.

# Render Postgres — créer, connecter, sécuriser, sauvegarder, supprimer

Date : 2026-12-16. Périmètre : reconstruction « from zero » d'une base Render Postgres. Recherche **uniquement** sur les pages officielles `render.com/docs` : aucun blog, aucune source secondaire, aucune supposition. Chaque affirmation est rattachée à une clé de source ; les passages entre guillemets sont les **phrases exactes** de la documentation (en anglais), reproduites telles quelles.

**Revalidation ciblée du 2027-01-01 :** la [documentation officielle Render Postgres Recovery and Backups](https://render.com/docs/postgresql-backups) a été reconsultée. Elle confirme PITR pour les bases payantes avec une fenêtre de trois jours sur Hobby et sept jours sur Pro ou supérieur ; elle confirme également une rétention de sept jours pour les exports logiques et l'absence d'exports logiques gérés pour les bases Free. Cela ne remplace pas un test de restauration sur une base et des fichiers de l'application.

> Les pages sont aussi servies en Markdown à `<URL>.md` (ex. `https://render.com/docs/postgresql-backups.md`) ; les URL citées ci-dessous sont les URL canoniques demandées. Aucune page `api-docs.render.com` ni `dashboard.render.com` n'a été ouverte : seules les pages `render.com/docs` l'ont été.

## Liste des sources

| Clé | URL exacte | Rôle |
| --- | --- | --- |
| S1 | https://render.com/docs/postgresql | Page d'index (« Deploy fully managed, enterprise-grade databases… ») : création, encryption, suppression. |
| S2 | https://render.com/docs/postgresql-creating-connecting | « Create and Connect to Render Postgres » : création, URLs interne/externe, SSL, restriction IP, limites de connexions, suppression. |
| S3 | https://render.com/docs/postgresql-connection-pooling | « Connection Pooling for Render Postgres » : PgBouncer intégré, configuration par défaut, port 6432. |
| S4 | https://render.com/docs/environment-variables | « Default Environment Variables » : liste exhaustive des variables injectées par défaut. |
| S5 | https://render.com/docs/postgresql-backups | « Render Postgres Recovery and Backups » : PITR, exports logiques, `pg_dump` / `pg_restore`. |
| S6 | https://render.com/docs/configure-environment-variables | « Environment Variables and Secrets » : `DATABASE_URL` comme clé choisie par l'utilisateur, `fromDatabase`, groupes d'environnement. |
| S7 | https://render.com/docs/free | « Deploy for Free » : limitations du plan Free pour Postgres. |
| S8 | https://render.com/docs/regions | « Regions » : liste exacte des régions, impossibilité de changer de région. |
| S9 | https://render.com/docs/private-network | « Private Network » : URL interne Postgres, hostname privé, même région + même workspace. |

**La page `https://render.com/docs/postgresql-backups` existe (HTTP 200) : ce n'est pas un 404.** Son contenu est la source S5.

---

## 1. Création d'une instance Postgres

Source : S2, onglet *Dashboard* de « Create your database ». Wording exact des docs :

1. « **Go to** [dashboard.render.com/new/database](https://dashboard.render.com/new/database), **or click *+ New > Postgres* in the Render Dashboard.** »
2. « **Provide a helpful *Name* for your database.** » — « You can change this value at any time. »
3. « **Optionally fill in the *Database* and/or *User* fields** if you want to set your PostgreSQL `dbname` and/or username. » — « Render generates values for either of these that you don't specify. » — « You *can't* change these values after creating your database. »
4. « **Choose a *Region* to run your database in.** » — « Choose the same region as your services that will connect to the database. This minimizes latency and enables communication over your private network. »
5. « **Optionally choose a *PostgreSQL Version* (defaults to 18).** » — « Major versions 13 through 19 are available for all new instances. » — « Versions 11 and 12 are available for workspaces that have at least one *existing* database on the corresponding version. »
6. « **Scroll down and select a *compute plan* for your database. This determines its available CPU and RAM.** »
7. « **Scroll down and set your database's initial storage, in GB.** » — « You can specify 1 GB or any multiple of 5 GB. » — « You can increase your storage later, but you can't decrease it. »
8. « **Optionally enable *Storage Autoscaling*.** » — « Whenever your database is 90% full, Render automatically increases its storage by 50%, rounded up to the nearest multiple of 5 GB. You can't reduce storage after increasing it. »
9. « **Click *Create database*.** » — « You're all set! Your new database's status updates to *Available* in the Render Dashboard when it's ready to use. »

**Régions (S8, wording exact du corps de page)** : « Oregon, USA », « Ohio, USA », « Virginia, USA », « Frankfurt, Germany », « Singapore ». Le glossaire de S8 donne la variante courte : « *Oregon*, *Ohio*, *Virginia*, *Frankfurt*, or *Singapore* ». S8 ajoute : « **Render doesn't currently support changing the region for an existing service or database.** Instead, create a new service or database in the desired region, then migrate your configuration and data as needed. »

**Plan (S2)** : le doc parle de « *compute plan* », « This determines its available CPU and RAM », et renvoie à `https://render.com/docs/compute-plans.md?tab=postgres`. Le glossaire S2 précise : « Compute plans were previously known as *instance types*. » Exemples donnés par le glossaire pour un *web service* : « *`free`*: 0.1 CPU / 512 MB RAM », « *`0.5c-512mb`*: 0.5 CPU / 512 MB RAM », « *`1c-2g`*: 1 CPU / 2 GB RAM ». **Aucun nom de plan Postgres spécifique n'est énoncé dans les pages consultées** (voir « Non documenté ici »).

**Plan Free (S7, « Free Postgres »)** : « Only _one_ Free Render Postgres database can be active for any given workspace. », « Free Render Postgres databases have a fixed storage capacity of 1 GB. », « *Free Render Postgres databases expire 30 days after creation.* An expired Free database is inaccessible unless you upgrade it to a paid compute plan. » S7 ajoute : « After a Free database expires, you have a grace period of 14 days to upgrade it to a paid compute plan. After the grace period, Render *deletes* the database (along with all of its data). »

Autres voies de création documentées (S2) : CLI (`render pg create`, avec `--name`, `--database-name`, `--database-user`, `--region`, `--version`, `--plan`, `--disk-size-gb`, `--disk-autoscaling`) et API (« make a request to the [Create Postgres instance](https://api-docs.render.com/reference/create-postgres.md) endpoint »). Ces endpoints externes n'ont pas été ouverts.

---

## 2. Internal Connection String vs External Connection String

Source : S2, « Connect to your database ».

> « **Every Render Postgres database has two different URLs for incoming connections:** »
> « - An *internal URL* for connections from your other Render services hosted in the _same region_ »
> « - An *external URL* for connections from _everything else_ »
>
> « ***Use the internal URL wherever possible.*** It minimizes query latency by enabling communication over your private network. »

### Formats exacts tels que documentés (S2)

```text
postgresql://USER:PASSWORD@INTERNAL_HOST:PORT/DATABASE
postgresql://USER:PASSWORD@EXTERNAL_HOST:PORT/DATABASE
```

Ce sont les **seuls** formats explicitement écrits dans les pages consultées : `INTERNAL_HOST` et `EXTERNAL_HOST` y sont des paramètres, pas des valeurs littérales (voir « Non documenté ici »). S2 précise : « Use whichever format your framework expects for database credentials. » et « Render Postgres uses the default PostgreSQL port `5432`. You can usually leave this port unspecified. »

### Internal URL — quand ça marche

- « **To use the internal URL, your connecting service and your database must belong to the same account and region.** » (S2)
- « Wherever possible, connect to your database using its internal URL. Internal connection details are available on your database's *Info* page in the Render Dashboard » (S2).
- S9 : « Each Render Postgres and Key Value instance has an internal URL specifically for private network connections. » ; « This value is available from each service's *Connect* menu in the Render Dashboard (see the *Internal* tab) » ; « Other Render services are on the same private network if they're deployed in the same region _and_ they belong to the same workspace. »
- S9 : « It uses stable internal hostnames and IPs that dynamically map to individual instance addresses (which can change between deploys). »
- Cas d'usage : **depuis un service Render (web service, worker, cron…) dans la même région et le même compte/workspace** → internal URL.

### External URL — quand ça marche

- « ***External URL connections are slower because they traverse the public internet.*** To minimize latency, use your database's [internal URL] when connecting from a Render service running in the same region. » (S2)
- « Tools and systems outside of Render can connect to your database via its external URL, available from its *Info* page in the Render Dashboard » (S2).
- « Most database clients understand the external URL » ; « You can also run the provided *PSQL Command* directly in your terminal to start a psql session. » (S2)
- Cas d'usage : **depuis l'extérieur de Render** (machine locale, outils d'admin, systèmes tiers) → external URL.
- Les deux URL sont « available from the *Connect* menu in the top-right corner of your database's page in the Render Dashboard » (S2).

### Restrictions d'accès externe (S2, « Restricting external access »)

> « *These rules apply only to connections that use your database's [external URL]. Your Render services in the same region as your database can always connect using your database's [internal URL].* »
>
> « By default, your Render Postgres instance is accessible from any IP address (if the connection uses valid credentials). You can modify this default behavior by restricting access to a set of IPs or even disabling external access entirely. »

Dashboard : « go to your database's *Info* page and scroll down to the *Networking* section » ; « You can specify IP address blocks using CIDR notation. The default block is `0.0.0.0/0`, which allows access from any IP address. » CLI : `render pg update my-database --ip-allow-list "cidr=203.0.113.5/32,description=office"` ; avertissement exact : « *Passing `--ip-allow-list` to this command _replaces_ your database's existing IP allow list.* Make sure to include _all_ address blocks you want to allow, including any existing blocks. » Pour désactiver totalement : `render pg update my-database --clear-ip-allow-list`. API : paramètre `ipAllowList`.

---

## 3. TLS / SSL et valeurs de `sslmode` documentées

Source : S2.

**Connexions internes** (« SSL modes for internal connections ») :
> « Internal connections optionally support TLS using self-signed certificates. »
> « Because these certificates are self-signed, internal connections do not support `sslmode=verify-ca` or `sslmode=verify-full`. To require TLS and prevent plaintext fallback, set `sslmode=require`. »

**Connexions externes** :
> « External connections to your database are always encrypted in transit using Render-managed TLS certificates. Render rejects external connections that set `sslmode=disable`. Set `sslmode=require` to require TLS. »

**Valeurs de `sslmode` explicitement citées par Render** : `verify-ca` (non supporté en interne), `verify-full` (non supporté en interne), `disable` (rejeté en externe), `require` (valeur à utiliser pour exiger TLS dans les deux cas). Pour la sémantique complète, S2 renvoie à la documentation PostgreSQL : `https://www.postgresql.org/docs/current/libpq-ssl.html` (source externe non ouverte ici).

**Dépannage TLS (S2, « Common external connection issues »)** :
- « *"FATAL: No SNI information found"* » → « Make sure your PostgreSQL client always connects using your database's full external connection URL, _not_ an IP address that the hostname resolved to during a previous connection attempt. »
- « *TLS handshake errors* » → « Confirm that your PostgreSQL client supports TLS version 1.2 or higher, and that it supports any of the following cipher suites : » `TLS_AES_128_GCM_SHA256`, `TLS_AES_256_GCM_SHA384`, `TLS_CHACHA20_POLY1305_SHA256`, `TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256`, `TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256`, `TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384`.

**Chiffrement au repos (S1, « Encryption »)** : « Render Postgres databases are encrypted at rest using AES-256 data encryption. This encryption applies to both primary and replica instances, along with all backups. »

---

## 4. Connection pooling et limites de connexions

### Limites par plan (S2, « Connection limits »)

> « Your database's maximum number of simultaneous connections depends on its compute plan's total memory (RAM) : »

| Memory | Max Connections |
| --- | --- |
| < 8 GB | 100 connections |
| 8 GB <= memory < 16 GB | 200 connections |
| 16 GB <= memory < 32 GB | 400 connections |
| >= 32 GB | 500 connections |

« If you're approaching your connection limit, consider upgrading your compute plan or implementing connection pooling. »

> « *Databases on a legacy instance type support fewer connections:* »

| Memory | Max Connections |
| --- | --- |
| <= 6 GB | 97 connections |
| Between 6 GB and 10 GB | 197 connections |
| >= 10 GB | 397 connections |

« You can move your database to a flexible plan by changing its compute plan. »

### Pooling (S3)

> « *Render Postgres now supports integrated connection pooling with PgBouncer.* »
>
> « If your Render Postgres database requires more simultaneous connections than its compute plan allows, you can enable *connection pooling* for it at no additional cost. When enabled, Render runs PgBouncer in front of your database to manage its connection volume »
>
> « With this setup, you update your clients to connect to PgBouncer instead of connecting directly to your database. PgBouncer maintains a pool of reusable connections to handle queries from thousands of clients. »
>
> « PgBouncer runs on the same underlying host as the database itself, minimizing the latency introduced by this additional hop. »
>
> « ***Connection pooling is not available for free databases.*** » / FAQ : « No. Connection pooling requires a paid compute plan. »

« *It depends.* A connection pool is most commonly useful in the following cases : » (a) « Your database's connection limit is too low for your number of concurrent clients. » ; (b) « Your database consistently receives surges of short-lived connections from bursty workloads (such as from Render Workflows). » — « Outside of these cases, most databases _don't_ benefit meaningfully from a connection pool. »

**Mode** : « Render-managed PgBouncer uses *transaction-level pooling* (`pool_mode = transaction`). This means that clients requiring _session-level_ state or a dedicated long-lived connection should continue connecting directly to your database. » Connexion directe obligatoire si le client utilise : « Custom session variables (`SET SESSION …`) », « Temporary tables (`CREATE TEMPORARY TABLE …`) », « `LISTEN`/`NOTIFY` », « Session-level advisory locks ». « *If a significant percentage of your clients require the above features, do not enable connection pooling.* »

**Activation** : « *This step requires a database restart, unless you've enabled high availability.* » — « During a restart, your database is unavailable for a few minutes. » — « If you've enabled high availability, your database instead is unavailable for a few seconds (during the failover process). » Dashboard : « go to your database's *Info* page and scroll down to *General > Connection Pool* », « Toggle the switch. », « Confirm your action and click *Enable connection pool*. » Blueprint : `connectionPool: pgbouncer`. CLI : `render pg update my-database --connection-pool pgbouncer`. API : `{"connectionPool": "pgbouncer"}`. « Render immediately triggers a database restart or HA failover to initialize the connection pool. »

**URLs de pool** : « After your database finishes restarting, it has two new *connection pool URLs*, one for internal connections and one for external connections. » « These URLs are _almost_ identical to your database's _direct_ connection URLs, with one difference : they use the PgBouncer port `6432` instead of defaulting to the standard PostgreSQL port `5432`. » Exemple de valeur donnée : `"value": "postgresql://USER:PASSWORD@DATABASE_HOST:6432/DATABASE"`. Blueprint : `property: connectionPoolString`.

**Configuration PgBouncer par défaut (S3, tableau exact)** :

| Setting | Value | Details |
| --- | --- | --- |
| `pool_mode` | `transaction` | « Because connections are assigned per-transaction, _session_-level features like advisory locks and `LISTEN/NOTIFY` require connecting directly. » |
| `max_client_conn` | `30000` | « This is the maximum number of simultaneous connections PgBouncer accepts from clients, _not_ the number of connections it maintains to your database. » |
| `max_db_connections` / `default_pool_size` | `max_connections` minus 10 | « Render Postgres reserves 10 connections for direct database connections and internal operations. » |
| `client_idle_timeout` | `86400` (1 day in seconds) | « PgBouncer closes idle client connections after this duration. » |
| `server_login_retry` | `2` (seconds) | « If PgBouncer fails to connect to your database, it waits this long before retrying. » |
| PgBouncer port | `6432` | « _Direct_ database connections continue to use port `5432`. Only connections through PgBouncer use this port. » |

FAQ : « If you enable connection pooling for a primary database, Render automatically enables it for all of that database's read replicas. » ; idem pour le standby HA. « Not directly. » (personnalisation de la config PgBouncer) → contacter le support.

---

## 5. Sauvegardes, point-in-time recovery (PITR) et restauration

Source principale : S5. L'index S1 résume : « All paid Render Postgres databases provide point-in-time recovery and on-demand logical exports. »

### PITR

> « Render continually backs up paid Render Postgres databases to provide *point-in-time recovery* (*PITR*). This enables you to restore your database to a previous state from the past few days, so you can recover from an accidental table drop or other data loss. »
>
> « Render stores backups in the same region as your database. Your database's available recovery window depends on your workspace plan : »

| Workspace plan | Recovery window |
| --- | --- |
| *Hobby* | Past 3 days |
| *Pro* or higher | Past 7 days |

> « *Upgrading from Hobby does not retroactively "backfill" your recovery window.* Instead, your existing 3-day window extends to 7 days going forward. »

> « When you trigger PITR, Render spins up a _new_ database instance that reflects your original instance's state at a specified time in the past. This enables you to validate the new instance in isolation before updating your services to use it. »
>
> « - *If your recovery instance reflects the state you expect,* you can then configure your other services to use it instead of the original instance. »
> « - *Otherwise,* you can delete the recovery instance and initiate a new recovery using a different point in time. »

> ***Render does not provide recovery capabilities for databases on the Free compute plan.*** To enable these capabilities, upgrade your compute plan. »

**Procédure documentée (S5, « Perform a recovery »)** : 1. « select your database from the service list and open its *Recovery* page » ; 2. « Scroll down to the *Point-in-Time Recovery* section and click *Restore database* » ; 3. formulaire ; 4. « Provide a name for the new database instance. » ; 5. « Specify an available date and time to restore to. » — « You can't restore to a time that's within ten minutes of the current time. » ; 6. « Select whether to *Copy Existing Settings*. » — « The recovery instance _always_ copies the IP address allow list from the original instance. » ; 7. « Click *Start Recovery* to initiate the restore. » ; 8. « the recovery instance's status will advance from *Recovery In Progress* to *Creating*, and then to *Available* when it's ready to accept connections. » ; 9. « Validate that the data in the recovery instance is what you expect. » ; 10. « Update your services and other tools to connect to the recovery instance instead of the original instance. » ; 11. « After verifying that all systems are successfully connected to the recovery instance, you can delete or suspend the original instance. » — « The recovery is complete. Your recovery instance is now your primary instance. »

S5 ouvre aussi : « We're happy to help with restores and disaster recovery. Reach out to our support team in the Render Dashboard. »

### Exports logiques (« logical backups »)

> « You can create and export logical backups of your database in the Render Dashboard. Download these backups for long-term retention or to restore into a new database instance. »
>
> « Render retains logical backups for seven days after creation, regardless of your workspace plan. »
>
> ***Render does not create logical backups for databases on the Free compute plan.*** »
>
> « Render stores logical backups in the same region as your database, with one exception. Oregon databases in workspaces created before January 23, 2022 store logical backups in multi-region storage within the US. »

« From your database's *Recovery* page, click *Create export* » ; « You can't trigger an export if _another_ export is in progress for the same database. » ; « Each export is provided as a compressed archive (`.dir.tar.gz`). Click any export's download link to save it to your local machine. »

**Restauration depuis un export logique (S5)** — la doc **déconseille explicitement** cette voie en cas de perte de données :
> « *Read this before you proceed:* »
> « - The commands below include flags to _drop_ relevant database objects and then recreate them. »
> «   - Do not restore into a database that contains important data in the same schema as the export. »
> « - In the event of data loss, we recommend instead using *point-in-time recovery* to restore your database. »
> «   - PITR almost always enables you to recover more recent data than what's available in your latest export. »

Commande documentée (valeurs génériques, **aucun identifiant réel**) : `pg_restore --dbname=$external_database_url --verbose --clean --if-exists --no-owner --no-privileges --format=directory 2025-02-03T19:21Z/my_render_database_name`. Prérequis : « Install the version of the PostgreSQL client tools for the major PostgreSQL version you're restoring into (these include `psql` and `pg_restore`). »

**`pg_dump` (S5)** : « You can use the `pg_dump` utility to export your Render Postgres database to your local machine. Provide your database's external database URL where indicated ». Avertissement pour la restauration : « *Only restore exports into an empty database.* If your database contains tables or data, restoring from an export might produce errors or duplicate data. » S5 mentionne aussi `pg_dumpall` pour plusieurs bases et un guide « Backup Render Postgres to Amazon S3 » (`https://render.com/docs/backup-postgresql-to-s3.md`, non ouvert ici).

**Ce qui dépend du plan — synthèse strictement documentée** : PITR et exports logiques = **paid** uniquement (S1, S5, S7) ; fenêtre PITR = 3 jours (Hobby) vs 7 jours (Pro+) (S5) ; rétention des exports logiques = 7 jours **quel que soit le plan workspace** (S5) ; Free = « don't support any form of backups » (S7). Aucune autre variation par plan n'est énoncée dans les pages consultées.

---

## 6. Suppression d'une instance Postgres

Source : S1, « Deleting your database ».

> ***Render does not retain backups or snapshots of a deleted database instance!***
>
> Make sure to download any necessary backups before deleting your database.

> You can delete a database instance in the Render Dashboard. Scroll down to the bottom of your database's *Info* page and click *Delete Database*.

**Réversibilité** : les pages consultées n'écrivent pas le mot « irreversible » / « cannot be undone ». Le seul effet documenté est l'absence de rétention de backups ou de snapshots citée ci-dessus. Toute affirmation du type « la suppression est irréversible » irait au-delà du wording documenté (voir « Non documenté ici »). À rapprocher de S5 : « Otherwise, you can delete the recovery instance and initiate a new recovery using a different point in time » et de l'étape 11 de PITR « you can delete or suspend the original instance » — la doc ne précise pas de corbeille ni de délai de grâce pour la suppression manuelle.

À ne pas confondre avec le cas Free (S7) : « After a Free database expires, you have a grace period of 14 days to upgrade it to a paid compute plan. After the grace period, Render *deletes* the database (along with all of its data). »

---

## 7. Variables d'environnement injectées pour Postgres

**Constat documenté (S4)** : la page « Default Environment Variables » énumère les variables injectées automatiquement par Render. **Aucune variable de connexion à une base de données n'y figure** : ni `DATABASE_URL`, ni `POSTGRES_URL`, ni équivalent. La liste contient uniquement, pour « All runtimes » : `IS_PULL_REQUEST`, `RENDER`, `RENDER_CPU_COUNT`, `RENDER_DISCOVERY_SERVICE`, `RENDER_EXTERNAL_HOSTNAME`, `RENDER_EXTERNAL_URL`, `RENDER_GIT_BRANCH`, `RENDER_GIT_COMMIT`, `RENDER_GIT_REPO_SLUG`, `RENDER_INSTANCE_ID`, `RENDER_SERVICE_ID`, `RENDER_SERVICE_NAME`, `RENDER_SERVICE_TYPE`, `RENDER_WEB_CONCURRENCY`, `WEB_CONCURRENCY` ; puis des variables par runtime (`MIX_ENV`, `GO111MODULE`, `GOPATH`, `NODE_ENV`, `NODE_MODULES_CACHE`, `CI`, `FORWARDED_ALLOW_IPS`, `GUNICORN_CMD_ARGS`, `PIPENV_YES`, `VENV_ROOT`, `BUNDLE_*`, `GEM_PATH`, `MALLOC_ARENA_MAX`, `PASSENGER_*`, `PIDFILE`, `RAILS_*`, `CARGO_HOME`, `ROCKET_ENV`, `ROCKET_PORT`, `RUSTUP_HOME`) et des variables optionnelles (`PORT`, `ELIXIR_VERSION`, `ERLANG_VERSION`, `SKIP_INSTALL_DEPS`, `NODE_VERSION`, `BUN_VERSION`, `PYTHON_VERSION`, `POETRY_VERSION`, `UV_VERSION`, `RUSTUP_TOOLCHAIN`).

Avertissement exact de S4 : « *Other environment variables starting with `RENDER_` might be present in your build and runtime environments. However, variables not listed above are strictly for internal use and might change without warning.* » et « *Environment variable values are always strings.* »

**`DATABASE_URL` dans les docs (S6, S3)** : elle apparaît comme **clé choisie par l'utilisateur**, pas comme variable injectée :
- S6, « Reading environment variables from code » : « Each programming language provides its own mechanism for reading the value of an environment variable. Below are basic examples of reading the environment variable `DATABASE_URL`. » (exemples `process.env.DATABASE_URL`, `os.environ.get('DATABASE_URL')`, `ENV['DATABASE_URL']`, `os.Getenv("DATABASE_URL")`, `System.get_env("DATABASE_URL")`). C'est un exemple générique, pas une déclaration d'injection.
- S6, diagramme des groupes d'environnement : les variables partagées y sont illustrées sous les noms `DATABASE_URL` / `REDIS_URL`.
- S6, Blueprint : « - key: DB_URL » avec « fromDatabase: # Set DB_URL to the connection string for the db 'mydb' » / « name: mydb » / « property: connectionString ».
- S3, Blueprint pour le pool : « - key: DATABASE_URL », « fromDatabase: », « name: my-db », « property: connectionPoolString ».
- S3, « Update your client connections » (Dashboard) : « Find the environment variable containing your database's connection URL (most commonly `DATABASE_URL`). » puis « Update the value of the environment variable to the new connection pool URL. » et « Select *Save and deploy* from the save dropdown. »

**Conclusion prudente** : les pages consultées ne documentent **aucune** variable d'environnement automatiquement injectée spécifiquement pour Postgres. La chaîne de connexion est récupérée depuis le Dashboard (*Connect* / *Info*) puis stockée par l'utilisateur dans une variable (souvent nommée `DATABASE_URL`), ou fournie via Blueprint `fromDatabase` (`connectionString` / `connectionPoolString`), un groupe d'environnement ou l'API.

---

## Non documenté ici :

- **Le hostname littéral** des URLs interne et externe (par ex. un suffixe du type `.render.com` ou un suffixe `.internal`). Les pages ne donnent que les gabarits `postgresql://USER:PASSWORD@INTERNAL_HOST:PORT/DATABASE` et `postgresql://USER:PASSWORD@EXTERNAL_HOST:PORT/DATABASE` ; la valeur réelle est à lire dans le Dashboard (*Connect* / *Info*). Aucun hostname n'a été inventé ici.
- **Le nom exact d'un plan compute Postgres** (ex. type de plan payant précis) : les pages consultées décrivent le concept de « compute plan » et le lien vers `compute-plans.md`, mais ne listent pas les noms de plans Postgres dans leur corps. Seul le glossaire donne des exemples génériques de plans *web service* (`free`, `0.5c-512mb`, `1c-2g`). La page `https://render.com/docs/compute-plans.md?tab=postgres` n'a pas été ouverte.
- **Le terme « irréversible »** appliqué à la suppression : non écrit dans les pages consultées. Seul est documenté « Render does not retain backups or snapshots of a deleted database instance! ». Ni corbeille, ni délai d'annulation, ni comportement du bouton après confirmation ne sont décrits.
- **Une variable d'environnement injectée automatiquement pour Postgres** (ex. `DATABASE_URL`) : aucune dans la liste S4. Si Render en injecte une dans un cas particulier, cela n'est pas vérifiable à partir des pages consultées ; `DATABASE_URL` y est uniquement un exemple de clé définie par l'utilisateur.
- **Les valeurs `sslmode` autres que** `require`, `disable`, `verify-ca`, `verify-full` : non mentionnées par Render ici. Le détail de la sémantique est renvoyé à la doc PostgreSQL externe (non ouverte).
- **Les noms de plans workspace autres que** *Hobby* / *Pro or higher* pour la fenêtre PITR : non énumérés ; la doc ne donne que ces deux lignes.
- **Le fonctionnement des pages liées non ouvertes** : `api-docs.render.com/reference/create-postgres`, `.../retrieve-postgres-connection-info`, `.../update-postgres`, `.../update-env-var`, `compute-plans.md`, `backup-postgresql-to-s3.md`, `postgresql-high-availability.md`, `postgresql-read-replicas.md`, `postgresql-upgrading.md`, `cli-reference.md`, `blueprint-spec.md`, `metrics-streams-reference.md` et `www.postgresql.org/docs/current/libpq-ssl.html`. Leurs contenus n'ont pas été vérifiés et ne sont donc pas affirmés ici.
- **Aucun identifiant, mot de passe, URL réelle ni credential** n'est reproduit : seuls les gabarits et exemples génériques publics de la documentation (`USER`, `PASSWORD`, `INTERNAL_HOST`, `EXTERNAL_HOST`, `DATABASE_HOST`) apparaissent ci-dessus.
