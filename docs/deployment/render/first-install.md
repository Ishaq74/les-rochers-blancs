# Première installation sur Render

## Statut de qualification

| Contrôle | État connu |
|---|---|
| Référence documentaire | Sources Render relues le 29 décembre 2026 ; revalidation ciblée le 1er janvier 2027 ; code de référence initial audité au commit `d9ac65dfb2a4`. |
| Branche/commit déployé sur Render | Aucun déploiement Render réel de cette branche n'est consigné. |
| Build | Le workflow ne construit pas encore l'image Docker complète ; le build Node n'est pas une preuve de build Docker. |
| Runtime hébergé | Web Service, health check, migrations et déploiement Render réel non testés sur ce commit. |
| Services externes | PostgreSQL managé, disque persistant et fournisseur email réel à vérifier dans le workspace cible. |
| Sauvegarde/restauration | Round-trip automatisé PostgreSQL 17 + archives uploads/factures synthétiques réussi en CI (workflow #53231115448, 2 janvier 2027). Aucune restauration sur disque Render ou service Render réel n'a été exécutée. |
| Limites restantes | Le runtime Docker minimal n'embarque pas les outils Drizzle ; le port `4321`, le disque et les restrictions SMTP/plan doivent être configurés explicitement. |
| Validation CI (02/01/2027) | Workflow #53231115448 sur le commit `19130d5ccfe8b9dd892c314806e1cd91517f0e09` : contrôles docs, migrations, tests, build et smoke tests passés ; l'essai isolé de restauration PostgreSQL + archives de fichiers synthétiques a réussi. Le runtime et la restauration sur la plateforme réelle restent non testés. |

Ce parcours crée un nouvel environnement Render sans supprimer de ressource existante. Pour une mise à jour, voir [Mettre à jour un déploiement Render](updates.md). Pour une suppression/recréation volontaire, lire [Reconstruction d'un environnement existant](rebuild-existing.md).

## Ce que le dépôt attend

- Un Web Service Render construit depuis le [Dockerfile](../../../Dockerfile) à la racine du dépôt.
- Une base PostgreSQL managée en PostgreSQL 17, dans le même compte Render et la même région que le Web Service.
- `DATABASE_URL`, `BETTER_AUTH_SECRET` et `SITE_URL` configurés dans Render.
- Un disque persistant monté sur `/app/storage` pour les fichiers téléversés et les documents de facturation. Les disques persistants nécessitent un Web Service payant ; un service Free ne convient pas à cette application en production.
- Un fournisseur email réel pour les flux qui délivrent des messages.
- Les migrations et le seed exécutés avec les outils présents dans le dépôt, avant d'exposer l'application.

Le dépôt ne contient pas de `render.yaml`. La configuration décrite ici se fait dans le tableau de bord.

## 1. Préparer les valeurs locales

1. Vérifiez la branche et le commit à déployer.
2. Préparez un fichier local `.env.render` à partir de [`.env.example`](../../../.env.example). Ce fichier doit rester ignoré par Git et ne doit pas entrer dans l'image Docker.
3. Définissez au minimum `DATABASE_URL`, `BETTER_AUTH_SECRET`, `SITE_URL`, l'identité vendeur nécessaire à la facturation et les variables du fournisseur email choisi.
4. Ne conservez pas `ADMIN_PASSWORD` comme variable persistante de service après le bootstrap initial.

## 2. Créer PostgreSQL

1. Depuis le tableau de bord Render, créez une base Postgres.
2. Choisissez la version PostgreSQL **17**, pour rester aligné avec la version déclarée et testée par le dépôt. Render propose PostgreSQL 18 par défaut sur les nouvelles bases ; ne laissez pas le défaut 18 sans avoir qualifié cette version dans le projet. Source : [Render — Create and Connect to Render Postgres](https://render.com/docs/postgresql-creating-connecting), vérifié le 29 décembre 2026.
3. Choisissez une région et créez la base dans le même compte Render et la même région que le futur Web Service. Ces deux conditions sont requises pour utiliser l'URL interne et le réseau privé. Source : [Render — Connect to your database](https://render.com/docs/postgresql-creating-connecting), vérifié le 29 décembre 2026.
4. Choisissez un plan adapté à la production. Une base Free expire après 30 jours et n'offre pas de sauvegarde gérée ; ne l'utilisez pas pour une base de production.
5. Copiez l'Internal Connection String depuis le menu Connect. Ne la publiez pas et ne la commitez pas.
6. Ajoutez `?sslmode=require` à la chaîne de connexion. Render exige TLS pour les connexions externes ; `require` convient aussi à ses certificats internes auto-signés.

Référence : [Postgres sur Render](reference/postgres.md).

## 3. Installer le schéma et les données

Avant la première mise en ligne, exécutez les migrations depuis une machine d'administration qui possède le dépôt, Node.js, pnpm et les dépendances de développement. Le conteneur runtime du dépôt ne contient pas `drizzle/`, `drizzle.config.ts` ni `drizzle-kit`.

Depuis la racine du dépôt, installez les dépendances du commit exact puis, après avoir rempli `.env.render`, exportez ses variables dans le shell et exécutez :

```bash
pnpm install --frozen-lockfile
```


```bash
set -a
. ./.env.render
set +a

pnpm db:wait
pnpm exec tsx scripts/db-baseline.ts
pnpm exec drizzle-kit migrate
pnpm exec tsx scripts/db-check.ts
pnpm exec tsx scripts/seed.ts
```

Les scripts `db:baseline`, `db:check`, `db:seed` et `seed:admin` du `package.json` chargent explicitement `.env`. Pour utiliser `.env.render`, le script ci-dessus appelle directement les fichiers TS/Drizzle après export des variables. Le fichier doit être au format shell-compatible ; protégez-le avec des permissions restrictives, ou injectez les variables avec un gestionnaire de secrets sans le sourcer. Le baseline est une vérification prudente : sur une base neuve, il ne fait rien ; sur un schéma historique complet sans journal, il peut marquer les migrations connues comme appliquées. Il refuse un schéma partiel.

Créez le compte administrateur initial uniquement si nécessaire, avec un mot de passe temporaire fort. Utilisez `pnpm exec tsx scripts/create-admin.ts` après avoir exporté les variables. Attention : si l'adresse existe déjà, le script met à jour le mot de passe du compte, mais ne promeut pas un compte utilisateur ordinaire au rôle admin. Vérifiez le compte cible avant toute exécution.

## 4. Créer le Web Service Docker

1. Créez un Web Service depuis le dépôt GitHub.
2. Choisissez la branche de production, en général `main`.
3. Choisissez le runtime Docker.
4. Laissez le contexte à la racine du dépôt et utilisez `./Dockerfile`.
5. Utilisez la même région que PostgreSQL.
6. Activez le déploiement automatique uniquement après avoir vérifié que la branche liée est bien celle qui doit partir en production.

Render attend par défaut le port `10000` et permet de le remplacer par une variable `PORT` configurée dans le service. Source : [Render — Web Services](https://render.com/docs/web-services), vérifié le 29 décembre 2026. Le Dockerfile de ce dépôt fixe `HOST=0.0.0.0`, `PORT=4321`, expose `4321` et son instruction Docker `HEALTHCHECK` interroge `localhost:4321`. Configurez donc explicitement `PORT=4321` dans l'environnement Render (étape 5) : cela aligne le port attendu par Render, le port d'écoute de l'application et le healthcheck de l'image. Si vous choisissez un autre port, modifiez et validez aussi les valeurs correspondantes dans le Dockerfile.

Référence : [Docker on Render](https://render.com/docs/docker) et [Deploying on Render](https://render.com/docs/deploys).

## 5. Configurer les variables du service

Configurez les valeurs dans Environment côté Render :

| Variable | Règle |
|---|---|
| `DATABASE_URL` | Internal Connection String, avec `?sslmode=require`. |
| `BETTER_AUTH_SECRET` | Secret aléatoire d'au moins 32 caractères. |
| `SITE_URL` | Origine publique HTTPS, sans chemin ni identifiants. |
| `PORT` | `4321` — doit être aligné sur le `PORT`, l'`EXPOSE` et le `HEALTHCHECK` définis dans le Dockerfile de ce dépôt. |
| `INVOICE_ISSUER_*` | Identité vendeur vérifiée ; ne pas recopier une valeur non confirmée. |
| `SMTP_PROVIDER` | `NODEMAILER`, `RESEND` ou `BREVO` avec les clés correspondantes. `LOG` ne délivre aucun email. |

Render ne crée pas automatiquement une variable `DATABASE_URL` pour le service ; vous devez la renseigner. Ne configurez pas `TRUSTED_PROXY_IPS` sur Render : l'application utilise le mécanisme de détection de la plateforme.

### Emails et restrictions réseau Render

Render bloque les connexions sortantes TCP vers le port `25` sur tous les services. Les ports SMTP `465` et `587` sont également bloqués sur les Web Services Free ; ces services doivent utiliser l'API REST de leur fournisseur. Sur un service payant, un fournisseur tiers peut être utilisé via `465` ou `587`, ou via son API REST. Dans ce dépôt, `RESEND` et `BREVO` utilisent leurs API ; `NODEMAILER` utilise SMTP. La cible de production exigeant aussi un disque persistant, utilisez un Web Service payant si vous devez conserver uploads et factures sur Render.

Source : [Render — Outbound Connection Limits](https://render.com/docs/outbound-connections).

## 6. Ajouter le disque persistant

Ajoutez un disque persistant au Web Service et définissez son mount path à :

```text
/app/storage
```

C'est le parent des chemins runtime `/app/storage/uploads` et `/app/storage/invoices`. Seuls les fichiers situés sous le mount path persistent.

Un disque Render est attaché à une seule instance et désactive les déploiements zero-downtime. Prévoyez une interruption lors des déploiements et ne planifiez pas plusieurs instances avec ce disque. Sauvegardez les fichiers du disque indépendamment de PostgreSQL.

Référence actuelle : [Render Persistent Disks](https://render.com/docs/disks).

## 7. Configurer le health check et le domaine

- Health Check Path : `/api/health`.
- Une réponse `2xx` ou `3xx` dans les cinq secondes est considérée comme saine.
- Ajoutez le domaine personnalisé dans Render et configurez les DNS selon les valeurs affichées.
- Vérifiez que `SITE_URL` correspond exactement à l'origine publique retenue.

Références : [Health checks](reference/health-checks.md) et [Domaines personnalisés](reference/domains.md).

## 8. Vérifier avant d'ouvrir au public

- [ ] Le déploiement est terminé et le service est disponible.
- [ ] `/api/health` renvoie un statut 2xx et `{"status":"ok"}`.
- [ ] Le domaine et TLS fonctionnent depuis l'extérieur.
- [ ] La connexion admin fonctionne.
- [ ] Un email de test est réellement délivré.
- [ ] Un upload est conservé après un redémarrage contrôlé.
- [ ] Un document de facturation est généré et relu.
- [ ] Les sauvegardes PostgreSQL et fichiers ont une stratégie distincte.

Voir [Checklist de production](../shared/production-checklist.md) et [Vérification](../verification.md).

## Limite importante : migrations Render

Le Dockerfile a une cible `migrate` qui contient les fichiers Drizzle et les dépendances de développement, mais la cible par défaut `runtime` ne les contient pas. Le fait que Render propose une commande *Pre-Deploy* ne signifie pas que cette commande peut accéder à la cible Docker `migrate`. Le parcours documenté ici exécute donc les migrations depuis une machine d'administration avant le déploiement. Toute automatisation différente doit être construite et vérifiée explicitement.