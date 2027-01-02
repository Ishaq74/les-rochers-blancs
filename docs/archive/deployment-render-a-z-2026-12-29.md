> **Archive historique — 29 décembre 2026.** Copie exacte du contenu de `docs/deployment/RENDER-DE-A-Z.md` sur `main` au commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`. Ce document conserve les informations de l'ancienne version, mais ne constitue pas un guide courant. Pour les instructions actuelles, revenir à l'index de [documentation](../README.md) et aux [parcours de déploiement](../deployment/README.md).

---

# Reconstruire Render depuis zéro — guide complet

Ce guide est fait pour être suivi seul, dans l'ordre, sans connaissance préalable. Il explique comment supprimer ton environnement Render actuel puis le recréer proprement, avec une base neuve qui correspond exactement au code `main`.

Règle suivie partout : aucun nom de champ, de bouton ou de variable n'est inventé. Ce que la documentation officielle ne dit pas est marqué **Non documenté**. Les sources sont listées à la fin.

---

## 0. Lis ceci avant de commencer

Six faits à connaître :

1. Il n'y a **aucun `render.yaml`** dans le dépôt. Toute la configuration se fait dans le tableau de bord Render.
2. Ton `.env.render` est un fichier **local**, ignoré par Git et exclu du build Docker. Il n'entre jamais dans l'image.
3. Render **n'injecte pas automatiquement `DATABASE_URL`**. Tu dois la définir toi-même dans le service.
4. Une base Render a deux URL : une **interne** (depuis un service Render du même compte et de la même région) et une **externe** (depuis l'extérieur). Les deux sont sur la page de la base, menu *Connect*.
5. Le health check HTTP réussit seulement si l'endpoint répond **2xx ou 3xx en moins de 5 secondes**.
6. Notre image `runtime` ne contient ni `drizzle/`, ni `drizzle-kit`, ni `drizzle.config.ts`. Une migration lancée par `Pre-Deploy Command` dans cette image n'est **pas vérifiée** — voir étape 8.

⚠️ Supprimer la base supprime toutes ses données. La doc dit exactement : « Render does not retain backups or snapshots of a deleted database instance! » Fais l'étape 1 avant.

---

## Étape 1 — Sauvegarder avant de supprimer

1. Ouvre https://dashboard.render.com
2. Sélectionne ta base Postgres (`dpg-...`).
3. Ouvre sa page **Recovery**.
4. Si ton plan est **payant** : clique **Create export**, puis télécharge l'archive `.dir.tar.gz` sur ta machine. La doc dit que les exports logiques sont conservés 7 jours.
5. Si ton plan est **Free** : la doc indique qu'il n'existe aucune sauvegarde. Passe à l'étape suivante en le sachant.

La doc recommande, en cas de perte de données, d'utiliser le PITR plutôt qu'un export : « In the event of data loss, we recommend instead using point-in-time recovery to restore your database. » La fenêtre PITR est de 3 jours en *Hobby* et 7 jours en *Pro or higher*.

✅ **Checkpoint** : tu as une archive téléchargée, ou tu es sur un plan Free et tu l'as accepté.

---

## Étape 2 — Supprimer l'ancien environnement

1. **Web Service** : la seule méthode documentée est la commande :

   ```bash
   render services delete <serviceID|serviceName>
   ```

   Sans `--confirm`, la commande montre ce qui serait supprimé et ne change rien. Avec `--confirm`, elle supprime.

   **Non documenté** : le libellé exact du bouton de suppression dans le tableau de bord. Regarde la page du service si tu préfères le faire au clic.

2. **Postgres** : ouvre la page **Info** de la base, descends jusqu'en bas et clique **Delete Database**. Une confirmation est attendue ; son texte n'est pas documenté.

✅ **Checkpoint** : l'ancien Web Service et l'ancienne base n'existent plus.

---

## Étape 3 — Créer la nouvelle base Postgres

1. Ouvre https://dashboard.render.com/new/database, ou utilise **+ New > Postgres** dans le dashboard.
2. Renseigne les champs, avec les libellés exacts de la doc :
   - **Name** : un nom utile.
   - **Database** et **User** : optionnels. La doc précise qu'on ne peut pas les changer après création.
   - **Region** : `Frankfurt, Germany` — la même région que le Web Service, pour le réseau privé et la latence.
   - **PostgreSQL Version** : optionnel.
   - **compute plan** : celui que tu choisis.
   - Stockage initial et, si tu veux, *Storage Autoscaling*.
3. Clique **Create database**. Le statut passe à **Available** quand la base est prête.

À savoir : une base **Free** expire 30 jours après création, fait 1 Go, et n'a aucune sauvegarde.

✅ **Checkpoint** : la base est au statut **Available**.

---

## Étape 4 — Récupérer la chaîne de connexion

1. Sur la page de la base, ouvre le menu **Connect**.
2. Onglet **Internal** : copie l'**Internal Connection String**. C'est celle à utiliser depuis le Web Service, car il est dans le même compte et la même région.
3. L'onglet externe donne l'**External Connection String**, à utiliser depuis ta machine ou un outil hors Render.

La forme documentée est :

```text
postgresql://USER:PASSWORD@HOST:PORT/DATABASE
```

Le port PostgreSQL par défaut est `5432`.

Règles TLS documentées :
- Connexions **externes** : toujours chiffrées, `sslmode=disable` est rejeté, utilise `sslmode=require`.
- Connexions **internes** : certificats auto-signés ; `sslmode=require` fonctionne, mais `verify-ca` et `verify-full` ne sont pas supportés.
- Utilise toujours l'URL **complète** : la doc signale l'erreur « FATAL: No SNI information found » si le client se connecte à une IP résolue lors d'une tentative précédente.

✅ **Checkpoint** : tu as la chaîne de connexion. Garde-la secrète.

---

## Étape 5 — Créer le Web Service

1. Ouvre https://dashboard.render.com/new.
2. Renseigne les champs avec ces valeurs :

| Champ | Valeur |
|---|---|
| `Name` | `les-rochers-blancs` |
| `Region` | `Frankfurt (EU Central)` |
| `Build / Source` | `Ishaq74 / les-rochers-blancs` |
| `Branch` | `main` |
| `Root Directory` | laisse vide |
| `Dockerfile Path` | `./Dockerfile` |
| `Docker Build Context Directory` | `.` |
| `Auto-Deploy` | `On Commit` |

Laisse `Registry Credential` et `Git Credentials` tels quels si tu n'en as pas besoin.

Pour conserver les uploads et les PDF de facturation, utilise un **Web Service payant** et ajoute un disque persistant depuis *Advanced* pendant la création, ou depuis la page *Disk* ensuite : *mount path* = `/app/storage`, la plus petite taille suffisante, puis *Add disk*. Render confirme que ce chemin convient à un `WORKDIR /app`. Le disque est limité à une seule instance et désactive le zero-downtime deploy ; ses snapshots quotidiens sont conservés sept jours. Sans ce disque, le filesystem est perdu à chaque redéploiement/redémarrage : n'utilise pas la facturation dans ce cas.

À propos du port : la doc dit que le service doit écouter sur `0.0.0.0`, que `PORT` vaut `10000` par défaut, que tu peux le surcharger dans le dashboard, et que Render détecte habituellement un port différent. Notre image écoute sur `4321`. Les ports `18012`, `18013` et `19099` sont réservés par Render.

✅ **Checkpoint** : le service est créé et le build démarre.

---

## Étape 6 — Définir les variables d'environnement

Dans le service **les-rochers-blancs** → section **Environment**, ajoute :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | la chaîne de l'étape 4, avec `?sslmode=require` |
| `BETTER_AUTH_SECRET` | au moins 32 caractères aléatoires |
| `SITE_URL` | ton origine publique, par exemple `https://les-rochers-blancs.onrender.com` — en `https`, sans chemin, sans identifiants |
| `ADMIN_PASSWORD` | mot de passe initial de l'administrateur, au moins 12 caractères |
| `INVOICE_ISSUER_NAME` | `Les Rochers Blancs` |
| `INVOICE_ISSUER_ADDRESS` | `Le Semnoz` |
| `INVOICE_ISSUER_CITY` | `Viuz-la-Chiesaz` |
| `INVOICE_ISSUER_POSTAL_CODE` | `74540` |
| `INVOICE_ISSUER_COUNTRY` | `FR` |
| `INVOICE_ISSUER_VAT_ID` | numéro de TVA confirmé par le propriétaire ; les sources publiques citées donnent `FR08331676205` |
| `INVOICE_ISSUER_SIREN` | SIREN confirmé par le propriétaire ; les sources publiques citées donnent `331676205` |
| `INVOICE_ISSUER_EMAIL` | adresse de facturation de l'émetteur |
| `UPLOADS_DIR` | `/app/storage/uploads` |
| `INVOICE_DOCUMENTS_DIR` | `/app/storage/invoices` |
| `SMTP_PROVIDER` | `NODEMAILER`, `RESEND` ou `BREVO` — pas `LOG` en production |
| Variables du provider SMTP | `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`, ou `RESEND_API_KEY`, ou `BREVO_API_KEY`, selon le provider |
| `SMTP_FROM_EMAIL` / `CONTACT_EMAIL` | expéditeur et destinataire du formulaire de contact |

Rappel : Render ne fournit pas `DATABASE_URL` tout seul. Cette variable est une clé que tu crées. Ne configure pas `TRUSTED_PROXY_IPS` sur Render : la variable native `RENDER=true` active la lecture de l'adresse client assainie `CF-Connecting-IP` par l'application ([preuves et sources](../research/render-web-service-primary.md#7-adresse-client-et-rate-limiting)).

Recopie les valeurs non secrètes et les secrets nécessaires dans ton `.env.render` local pour pouvoir lancer les commandes depuis ta machine. Ce fichier reste local et n'entre pas dans l'image.

✅ **Checkpoint** : toutes les variables nécessaires sont visibles dans Render, le provider SMTP est réel et l'identité du vendeur est confirmée.

---

## Étape 7 — Définir le Health Check Path

1. Dans le service → **Health Checks** → **Health Check Path**.
2. Mets exactement : `/api/health` — avec le slash initial. La doc exige un chemin commençant par `/`.

Ce que fait notre endpoint : il exécute `SELECT 1` sur la base.
- Base joignable → `200 {"status":"ok"}`.
- Base non joignable → `503 {"status":"error","message":"Database unreachable"}`.

Règle de Render : **2xx ou 3xx en 5 secondes = réussi**. Tout le reste est un échec. Sans domaine personnalisé vérifié, Render utilise le sous-domaine `onrender.com` comme en-tête `Host`.

Si le déploiement reste bloqué, la doc donne deux messages exacts :
- `HTTP health check failed (timed out after 5 seconds)` → vérifie CPU/RAM et une requête base trop lente.
- `HTTP health check failed with status code <N>` → l'endpoint a répondu hors 2xx–3xx ; regarde les logs.

La doc recommande aussi d'exclure le chemin du health check du rate limiter de l'application. Si tu ne peux pas isoler le problème, elle recommande de retirer temporairement le check HTTP : Render repasse alors au check TCP par défaut.

**Non documenté** : la phrase « Waiting for internal health check... » n'apparaît dans aucune des pages officielles consultées. Elle n'est donc pas attribuée à Render ici.

✅ **Checkpoint** : `/api/health` est enregistré.

---

## Étape 8 — Migrations et données sur la base neuve

La base est vide : il faut rejouer le schéma et les données depuis le dépôt.

Notre image `runtime` ne contient ni `drizzle/`, ni `drizzle-kit`, ni `drizzle.config.ts`. Donc **ne mets pas** une commande de migration dans `Pre-Deploy Command` en pensant que ça marchera : ce n'est pas vérifié.

Depuis **ta machine**, dans le dépôt, avec `DATABASE_URL` pointant vers la nouvelle base Render :

```bash
# Vérifie la connexion
npx tsx --env-file=.env.render scripts/db-check.ts

# Applique les migrations Drizzle sur la base neuve en chargeant .env.render
node --env-file=.env.render ./node_modules/drizzle-kit/bin.cjs migrate

# Rejoue les données de référence
npx tsx --env-file=.env.render scripts/seed.ts

# Crée le compte admin (ADMIN_PASSWORD doit être défini)
npx tsx --env-file=.env.render scripts/create-admin.ts
```

Ces commandes n'ont **pas pu être exécutées depuis l'environnement d'où j'écris** : le port PostgreSQL de Render était joignable mais la requête restait sans réponse. Elles sont documentées ici telles qu'elles existent dans le dépôt, à lancer depuis ta machine.

✅ **Checkpoint** : `pnpm exec drizzle-kit migrate` se termine sans erreur, et `db-check` affiche un nombre de tables cohérent.

---

## Étape 9 — Vérification finale

Dans le navigateur :

| URL | Résultat attendu |
|---|---|
| `https://les-rochers-blancs.onrender.com/api/health` | `{"status":"ok"}` |
| `https://les-rochers-blancs.onrender.com/fr/legal` | pas de « A definir » ni de `{{variable}}` ; SIRET, TVA, forme juridique, RCS, adresse et téléphone sont réellement présents |
| `https://les-rochers-blancs.onrender.com/sitemap-index.xml` | XML, origine publique, pas de `localhost` |
| `https://les-rochers-blancs.onrender.com/robots.txt` | texte, pointe vers le sitemap, pas de `localhost` |

Depuis le dépôt, sur ta machine :

```bash
pnpm check:migrations
pnpm check
pnpm build
node scripts/prod-smoke.mjs
```

✅ **Checkpoint** : tout passe. L'environnement est recréé et synchronisé avec `main`.

---

## Étape 10 — Si ça ne marche pas

| Symptôme | Cause documentée | Action |
|---|---|---|
| `503` sur `/api/health` | La base n'est pas joignable depuis le conteneur | Vérifie `DATABASE_URL` dans Render : hôte complet, `?sslmode=require`, même région si URL interne |
| `404` | Sous-domaine `onrender.com` désactivé, ou aucune route pour le chemin | Vérifie *Render Subdomain* et le chemin `/api/health` |
| `429` | Le rate limiter de l'application compte les health checks | Exclus le chemin du health check du rate limiter |
| `502` | Aucun déploiement réussi, ou hôte/port mal configuré | Vérifie `0.0.0.0`, `PORT`, et les logs de démarrage |
| Page lente au premier accès | Plan Free : le service sort de veille en environ une minute | Attends, puis recharge |
| `FATAL: No SNI information found` | Le client utilise une IP au lieu de l'URL complète | Recolle l'URL complète depuis *Connect* |

Si le déploiement échoue et que tu ne peux pas isoler la cause, la doc autorise à retirer temporairement le **Health Check Path** : Render repasse au check TCP par défaut. Remets `/api/health` dès que la base est joignable.

---

## Étape 11 — Ce qui reste après la reconstruction

- Faire confirmer par le propriétaire les valeurs légales issues de registres publics (le seed précise qu'aucune conformité n'est certifiée).
- Vérifier que le disque persistant conserve bien les uploads et les factures, et le sauvegarder avec la base.
- Configurer `INVOICE_SCHEMAS_DIR`, `SAXON_CP` et `VERAPDF_PATH` dans le runtime si les trois validations officielles doivent y être exécutées ; leur succès en CI ne prouve pas leur présence sur Render.
- Décider comment exécuter les futures migrations, puisque le chemin via `Pre-Deploy Command` dans l'image runtime n'est pas vérifié.
- Pour un déploiement VPS/Compose seulement, valider Caddy sur cet hôte puis contrôler les en-têtes avec `curl -I`. Render n'utilise pas le service Caddy du dépôt.

---

## Assistant interactif (optionnel)

Un assistant existe pour te guider dans le navigateur, étape par étape :

```bash
ENV_FILE=.env.render bash scripts/onrender-from-zero.sh
```

Il ouvre les URL, demande les valeurs, cache les secrets et écrit dans `.env.render`. Le skill correspondant est `/onrender-from-zero`. Ce fichier suffit si tu préfères avancer manuellement.

---

## Sources

Documentation officielle Render :
- https://render.com/docs/postgresql
- https://render.com/docs/postgresql-creating-connecting
- https://render.com/docs/postgresql-connection-pooling
- https://render.com/docs/postgresql-backups
- https://render.com/docs/web-services
- https://render.com/docs/deploys
- https://render.com/docs/disks
- https://render.com/docs/configure-environment-variables
- https://render.com/docs/health-checks
- https://render.com/docs/troubleshooting-deploys
- https://render.com/docs/custom-domains
- https://render.com/docs/free
- https://render.com/docs/cli-reference

Recherches citées dans le dépôt : `docs/research/render-postgres-primary.md`, `docs/research/render-web-service-primary.md`, `docs/research/render-health-primary.md`.

Fichiers du dépôt : `.env.example`, `package.json`, `Dockerfile`, `scripts/`, `.github/workflows/check.yml`.
