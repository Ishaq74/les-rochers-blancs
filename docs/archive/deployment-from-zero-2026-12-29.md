> **Archive historique — 29 décembre 2026.** Copie exacte du contenu de `docs/deployment/from-zero.md` sur `main` au commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`. Ce document conserve les informations de l'ancienne version, mais ne constitue pas un guide courant. Pour les instructions actuelles, revenir à l'index de [documentation](../README.md) et aux [parcours de déploiement](../deployment/README.md).

---

# Reconstruire depuis zéro

Procédure humaine, ordonnée. Aucun libellé d'interface n'est inventé : les noms de champs viennent des pages [docs/onrender](../onrender/README.md). Chaque étape cite sa source.

## 1. Avant de supprimer : exporter ou sauvegarder

Le PITR et les exports logiques existent seulement sur les plans payants. La fenêtre PITR est de 3 jours en *Hobby* et de 7 jours en *Pro or higher*. Les exports logiques sont conservés 7 jours, quel que soit le plan. Le plan Free n'a aucune sauvegarde.

Source : [Postgres, section 5](../onrender/postgres.md#5-sauvegardes-et-restauration).

En cas de perte de données, la documentation recommande : « In the event of data loss, we recommend instead using point-in-time recovery to restore your database. »

Source : [Postgres, section 5](../onrender/postgres.md#5-sauvegardes-et-restauration).

## 2. Supprimer l'ancien Web Service et l'ancienne Postgres

Pour supprimer l'ancien Web Service, la seule méthode documentée dans `render.com/docs` est la CLI : `render services delete <serviceID|serviceName>`. Sans `--confirm`, la commande affiche un aperçu et ne change rien. Avec `--confirm`, elle supprime le service. La procédure depuis le tableau de bord n'est pas documentée.

Source : [Web Service, « Suppression d'un service »](../onrender/web-service.md#suppression-dun-service).

Sur la page `Info` de la base, descendez jusqu'au bout et cliquez sur `Delete Database`. Une confirmation est attendue ; son libellé n'est pas documenté ici. La documentation affiche cet avertissement exact : « Render does not retain backups or snapshots of a deleted database instance! »

Source : [Postgres, section 6](../onrender/postgres.md#6-supprimer-la-base).

## 3. Créer la nouvelle Postgres

Créez la base avec `+ New > Postgres`. Renseignez `Name`, éventuellement `Database` et `User`, choisissez `Region`, `PostgreSQL Version` et un `compute plan`, puis cliquez sur `Create database`. La `Region` doit être la même que celle du Web Service : c'est nécessaire à la communication sur le réseau privé et cela réduit la latence.

Source : [Postgres, section 1](../onrender/postgres.md#1-créer-la-base).

Relevez les deux chaînes de connexion sur la page `Info` et dans le menu `Connect`, onglet `Internal` pour la chaîne interne. La chaîne interne fonctionne depuis un service Render dans le même compte et la même région ; la chaîne externe fonctionne depuis l'extérieur de Render.

Source : [Postgres, section 2](../onrender/postgres.md#2-url-interne-et-url-externe).

## 4. Créer le Web Service

Configuration retenue : dépôt GitHub `Ishaq74/les-rochers-blancs`, branche `main`, `Dockerfile Path` = `./Dockerfile`, `Docker Build Context Directory` = `.`.

Les libellés `Branch`, `Dockerfile Path` et `Docker Build Context Directory` sont ceux du tableau de bord décrit dans [Web Service, section 1](../onrender/web-service.md#1-champs-du-tableau-de-bord). La documentation précise que `Branch` désigne « the branch of the repository to use to build your service ».

Source : [Web Service, section 1](../onrender/web-service.md#1-champs-du-tableau-de-bord).

Le service doit écouter sur `0.0.0.0` ; le port `PORT` par défaut est `10000` et Render détecte habituellement un port différent.

Source : [Web Service, section 2](../onrender/web-service.md#2-port-binding).

## 5. Définir les variables d'environnement

D'après `.env.example`, définissez :

- `DATABASE_URL` — chaîne de connexion relevée à l'étape 3, avec `?sslmode=require` pour une base managée distante ;
- `BETTER_AUTH_SECRET` — au moins 32 caractères aléatoires ;
- `SITE_URL` — origine publique absolue en `https`, sans chemin ni identifiants ;
- `BETTER_AUTH_URL` — seulement si utilisé : `.env.example` le décrit comme alias obsolète, lu uniquement quand `SITE_URL` est absent ;
- `INVOICE_ISSUER_*` — identité complète et confirmée du vendeur, notamment `INVOICE_ISSUER_VAT_ID` et `INVOICE_ISSUER_SIREN` ;
- `SMTP_PROVIDER` et les clés du provider réel choisi — jamais `LOG` en production ;
- `ADMIN_PASSWORD` — uniquement pour le bootstrap initial de l'administrateur.

Ne définissez pas `TRUSTED_PROXY_IPS` sur Render : la plateforme est détectée automatiquement. Attachez un disque persistant `/app/storage` avant d'utiliser les uploads ou la facturation. La procédure détaillée et ses checkpoints sont dans le [guide canonique](RENDER-DE-A-Z.md).

Source : [.env.example](../../.env.example), [adresse client Render](../research/render-web-service-primary.md#7-adresse-client-et-rate-limiting).

Render n'injecte pas `DATABASE_URL` automatiquement. La page officielle « Default Environment Variables » ne contient aucune variable de connexion à une base. `DATABASE_URL` y apparaît comme clé choisie par l'utilisateur.

Source : [Postgres, section « Non documenté »](../onrender/postgres.md#non-documenté).

Les connexions externes sont toujours chiffrées et rejettent `sslmode=disable` ; les connexions internes avec certificats auto-signés acceptent `sslmode=require` mais pas `verify-ca` ni `verify-full`.

Source : [Postgres, section 3](../onrender/postgres.md#3-tls-et-valeurs-de-sslmode).

## 6. Définir le `Health Check Path`

Mettez `Health Check Path` à `/api/health`, avec le slash initial. La documentation exige un chemin qui commence par `/`.

Source : [Health checks, section 2](../onrender/health-checks.md#2-succès-échec-et-en-tête-host).

Règle de succès documentée : une réponse `2xx` ou `3xx` dans les cinq secondes. Toute autre réponse est un échec.

Source : [Health checks, section 2](../onrender/health-checks.md#2-succès-échec-et-en-tête-host).

## 7. Migrations : décision à prendre

L'image runtime du dépôt ne contient ni `drizzle/`, ni `drizzle-kit`, ni `drizzle.config.ts` : la cible `runtime` du [Dockerfile](../../Dockerfile) ne les copie pas, et `drizzle-kit` est une dépendance de développement éliminée par `pnpm prune --prod`.

Par conséquent, faire tourner une migration via `Pre-Deploy Command` dans cette image n'est pas vérifié ici. Ce n'est pas un fait documenté : c'est une décision à prendre avant la mise en ligne. Aucune affirmation supplémentaire sur ce que `Pre-Deploy Command` peut exécuter n'est avancée.

Sources : [Dockerfile](../../Dockerfile), [Web Service, section 1](../onrender/web-service.md#1-champs-du-tableau-de-bord), [Limites connues](known-limits.md#limites-connues).

## 8. Vérifier

Exécutez les contrôles locaux et les contrôles publics décrits dans [Vérification](verification.md).
