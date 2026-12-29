# Postgres sur Render

Cette page ne rapporte que des faits cités. Les phrases entre guillemets sont reproduites telles quelles, en anglais, depuis la documentation officielle. Aucun libellé d'interface n'est ajouté.

## Sources

| Clé | URL officielle |
| --- | --- |
| S1 | https://render.com/docs/postgresql |
| S2 | https://render.com/docs/postgresql-creating-connecting |
| S3 | https://render.com/docs/postgresql-connection-pooling |
| S4 | https://render.com/docs/environment-variables |
| S5 | https://render.com/docs/postgresql-backups |
| S6 | https://render.com/docs/configure-environment-variables |
| S7 | https://render.com/docs/free |
| S8 | https://render.com/docs/regions |
| S9 | https://render.com/docs/private-network |

Recherche d'origine : [render-postgres-primary.md](../research/render-postgres-primary.md). Références officielles recontrôlées le 29 décembre 2026.

## 1. Créer la base

Source : S2 — https://render.com/docs/postgresql-creating-connecting.

1. « Go to dashboard.render.com/new/database, or click + New > Postgres in the Render Dashboard. »
2. « Provide a helpful Name for your database. » La valeur peut changer plus tard.
3. « Optionally fill in the Database and/or User fields » pour fixer `dbname` et l'utilisateur. Render génère les valeurs non renseignées. « You can't change these values after creating your database. »
4. « Choose a Region to run your database in. » La documentation demande la même région que les services qui se connectent à la base.
5. « Optionally choose a PostgreSQL Version (defaults to 18). »
6. « Scroll down and select a compute plan for your database. This determines its available CPU and RAM. »
7. Stockage initial : 1 GB ou multiple de 5 GB. « You can increase your storage later, but you can't decrease it. »
8. « Optionally enable Storage Autoscaling. »
9. « Click Create database. » Le statut passe à *Available* quand la base est prête.

Régions documentées (S8 — https://render.com/docs/regions) : Oregon, Ohio, Virginia, Frankfurt, Singapore. « Render doesn't currently support changing the region for an existing service or database. » Il faut créer une autre base dans la région voulue, puis migrer la configuration et les données.

Plan Free (S7 — https://render.com/docs/free) : une seule base Free active par workspace, stockage fixe de 1 GB. « Free Render Postgres databases expire 30 days after creation. » Après expiration, un délai de grâce de 14 jours permet de passer à un plan payant.

## 2. URL interne et URL externe

Sources : S2 — https://render.com/docs/postgresql-creating-connecting ; S9 — https://render.com/docs/private-network.

> « Every Render Postgres database has two different URLs for incoming connections: »
> « An internal URL for connections from your other Render services hosted in the same region »
> « An external URL for connections from everything else »

> « Use the internal URL wherever possible. » Elle réduit la latence grâce au réseau privé.

Formats exactement documentés :

```text
postgresql://USER:PASSWORD@INTERNAL_HOST:PORT/DATABASE
postgresql://USER:PASSWORD@EXTERNAL_HOST:PORT/DATABASE
```

« Render Postgres uses the default PostgreSQL port 5432. You can usually leave this port unspecified. »

URL interne — quand elle fonctionne :

- « To use the internal URL, your connecting service and your database must belong to the same account and region. »
- Les détails internes sont sur la page *Info* de la base, et dans le menu *Connect*, onglet *Internal* (S9).
- S9 : « Other Render services are on the same private network if they're deployed in the same region and they belong to the same workspace. »

URL externe — quand elle fonctionne :

- « External URL connections are slower because they traverse the public internet. »
- « Tools and systems outside of Render can connect to your database via its external URL, available from its Info page in the Render Dashboard. »
- Les deux URL sont « available from the Connect menu in the top-right corner of your database's page in the Render Dashboard ».

Accès externe (S2, *Restricting external access*) : par défaut, toute IP peut se connecter avec des identifiants valides. La section *Networking* de la page *Info* permet de limiter les IP. Le bloc par défaut est `0.0.0.0/0`.

## 3. TLS et valeurs de `sslmode`

Source : S2 — https://render.com/docs/postgresql-creating-connecting.

Connexions internes :

> « Internal connections optionally support TLS using self-signed certificates. »
> « Because these certificates are self-signed, internal connections do not support `sslmode=verify-ca` or `sslmode=verify-full`. To require TLS and prevent plaintext fallback, set `sslmode=require`. »

Connexions externes :

> « External connections to your database are always encrypted in transit using Render-managed TLS certificates. Render rejects external connections that set `sslmode=disable`. Set `sslmode=require` to require TLS. »

Erreur documentée : « FATAL: No SNI information found ».

> « Make sure your PostgreSQL client always connects using your database's full external connection URL, not an IP address that the hostname resolved to during a previous connection attempt. »

Chiffrement au repos (S1 — https://render.com/docs/postgresql) : « Render Postgres databases are encrypted at rest using AES-256 data encryption. »

## 4. Limites de connexions et PgBouncer

Sources : S2 — https://render.com/docs/postgresql-creating-connecting ; S3 — https://render.com/docs/connection-pooling.

Limite documentée : en dessous de 8 GB de RAM, une base accepte 100 connexions simultanées maximum. Les paliers suivants sont 200, 400 et 500 connexions selon la RAM.

PgBouncer intégré (S3) :

- « Render Postgres now supports integrated connection pooling with PgBouncer. »
- Mode : « Render-managed PgBouncer uses transaction-level pooling (`pool_mode = transaction`). »
- Port : « they use the PgBouncer port 6432 instead of defaulting to the standard PostgreSQL port 5432. » « Direct database connections continue to use port 5432. »
- « Connection pooling is not available for free databases. » FAQ : « No. Connection pooling requires a paid compute plan. »
- Les clients qui utilisent des variables de session, des tables temporaires, `LISTEN`/`NOTIFY` ou des verrous advisory de session doivent rester en connexion directe.

## 5. Sauvegardes et restauration

Sources : S1 — https://render.com/docs/postgresql ; S5 — https://render.com/docs/postgresql-backups ; S7 — https://render.com/docs/free.

> « All paid Render Postgres databases provide point-in-time recovery and on-demand logical exports. »

PITR (S5) :

- Fenêtre : *Hobby* = 3 jours ; *Pro or higher* = 7 jours.
- « Upgrading from Hobby does not retroactively "backfill" your recovery window. »
- « Render does not provide recovery capabilities for databases on the Free compute plan. »
- « When you trigger PITR, Render spins up a new database instance » ; on valide cette instance avant de rediriger les services.

Exports logiques (S5) :

- « Render retains logical backups for seven days after creation, regardless of your workspace plan. »
- « Render does not create logical backups for databases on the Free compute plan. »
- Chaque export est une archive compressée `.dir.tar.gz`, téléchargeable depuis la page *Recovery*.

En cas de perte de données, la documentation recommande le PITR :

> « In the event of data loss, we recommend instead using point-in-time recovery to restore your database. »
> « PITR almost always enables you to recover more recent data than what's available in your latest export. »

Plan Free (S7) : « don't support any form of backups ».

## 6. Supprimer la base

Source : S1 — https://render.com/docs/postgresql.

> « Render does not retain backups or snapshots of a deleted database instance! »
> « Make sure to download any necessary backups before deleting your database. »

> « You can delete a database instance in the Render Dashboard. Scroll down to the bottom of your database's Info page and click Delete Database. »

## Non documenté

- Le hostname littéral des URLs interne et externe. Les pages ne donnent que les gabarits `INTERNAL_HOST` et `EXTERNAL_HOST`. La valeur réelle se lit dans le tableau de bord (*Connect* / *Info*).
- Le nom exact d'un plan compute Postgres. Les pages parlent de « compute plan » et renvoient à une page non ouverte, sans lister les noms.
- Le mot « irréversible » appliqué à la suppression. Seule l'absence de backups et de snapshots est documentée.
- Toute variable d'environnement injectée automatiquement pour Postgres (ex. `DATABASE_URL`) dans la liste S4. `DATABASE_URL` y apparaît comme clé choisie par l'utilisateur (S6).

Voir aussi : [Web Service](web-service.md), [Health checks](health-checks.md), [Procédures de déploiement Render](../deployment/render/README.md).
