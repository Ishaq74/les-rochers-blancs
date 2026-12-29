# Références de configuration

Fiches unitaires des variables utilisées au build ou au runtime. Pour la liste synthétique et les règles communes, commencer par [Configuration commune](../configuration.md).

## Build et serveur

- [ASTRO_ADAPTER](ASTRO_ADAPTER.md) — cible Node standalone ou Vercel.
- [HOST](HOST.md) — adresse d'écoute du serveur Node.
- [PORT](PORT.md) — port d'écoute de l'application.
- [SITE_URL](SITE_URL.md) — origine publique canonique.

## Authentification

- [BETTER_AUTH_SECRET](BETTER_AUTH_SECRET.md) — secret de session.

## Base de données et attente

- [DATABASE_URL](DATABASE_URL.md) — chaîne de connexion PostgreSQL.
- [PGSSLMODE](PGSSLMODE.md) — repli de configuration TLS.
- [DB_WAIT_MAX_ATTEMPTS](DB_WAIT_MAX_ATTEMPTS.md) — nombre de tentatives de connexion.
- [DB_WAIT_DELAY_MS](DB_WAIT_DELAY_MS.md) — délai entre tentatives.

## Stockage

- [UPLOADS_DIR](UPLOADS_DIR.md) — répertoire des fichiers téléversés.

La source de présence et d'exemples est [`.env.example`](../../../../.env.example). La manière dont une plateforme injecte les variables est décrite dans le runbook correspondant ; ne confondez pas un `EnvironmentFile` ou un `env_file` avec un fichier `.env` présent sur le disque.