# Web Service sur Render

Cette page ne rapporte que des faits cités. Les noms de champs listés ci-dessous sont ceux du tableau de bord fourni par le propriétaire. Aucun autre libellé d'interface n'est ajouté.

## Sources

| Clé | URL officielle |
| --- | --- |
| S1 | https://render.com/docs/web-services |
| S2 | https://render.com/docs/troubleshooting-deploys |
| S3 | https://render.com/docs/health-checks |

Les clés S1, S2 et S3 sont propres à cette page. S2 et S3 sont rapportés via [render-health-primary.md](../../../research/platforms/render/health-checks.md). Une recherche primaire dédiée est disponible : [render-web-service-primary.md](../../../research/platforms/render/web-service.md). Elle couvre aussi `https://render.com/docs/deploys`, `https://render.com/docs/docker`, `https://render.com/docs/your-first-deploy`, `https://render.com/docs/monorepo-support` et `https://render.com/docs/cli-reference`.

## 1. Champs du tableau de bord

Libellés du tableau de bord fourni, et uniquement ceux-là :

- `Name`, `Region`
- `Build / Source`, `Branch`, `Root Directory`, `Registry Credential`, `Dockerfile Path`, `Docker Build Context Directory`, `Git Credentials`, `Build Filters`, `Included Paths`, `Ignored Paths`
- `Deploy / Docker Command`, `Pre-Deploy Command`
- `Auto-Deploy`, `Deploy Hook`
- `Custom Domains`, `Render Subdomain`, `PR Previews`, `Edge Caching`, `Notifications`
- `Health Check Path`, `Maintenance Mode`

Ce que la documentation officielle énonce sur certains de ces champs (S1) :

- `Name` : « A name to identify your service in the Render Dashboard. Your service's onrender.com subdomain also incorporates this name. »
- `Region` : « The geographic region where your service will run. Your services in the same region can communicate over their shared private network. »
- `Branch` : « The branch of the repository to use to build your service. »

S1 décrit aussi, dans la liste des fonctionnalités : « Custom domains », « Edge caching for static assets » et « Maintenance mode ». S3 demande pour un chemin de check HTTP : « Specify a path starting with a / character. »

Faits documentés sur d'autres libellés de la liste ([render-web-service-primary.md](../../../research/platforms/render/web-service.md), section 1.3) :

- `Dockerfile Path` : « If your Dockerfile is not in your root directory, specify its path in the Dockerfile Path field » ; le défaut documenté dans un Blueprint est `./Dockerfile`.
- `Registry Credential` : « provide a corresponding credential in the Registry Credential field under Advanced » pour les dépendances d'image privées.
- `Root Directory` : « Specify the subdirectory that represents your application root. Your build and start commands will run from this directory. » Sans valeur, Render utilise la racine du dépôt.
- `Docker Build Context Directory` : la documentation emploie « Docker build context directory » comme réglage relatif au `rootDir`. Aucun champ de création intitulé exactement « Docker build context » n'est confirmé.

Les autres libellés de la liste sont rapportés tels quels, sans description inventée.

### `Pre-Deploy Command`

Ce que Render documente ([render-web-service-primary.md](../../../research/platforms/render/web-service.md), section 4) : la commande s'exécute après le build et avant le déploiement ; elle est recommandée pour les migrations ; elle tourne sur une instance séparée ; les changements faits au système de fichiers ne sont pas repris dans le service déployé ; la limite est de 30 minutes ; elle est réservée aux web services payants. Aucune page lue ne garantit qu'une migration puisse réussir dans une image runtime minimale.

Ce que `Pre-Deploy Command` peut ou ne peut pas exécuter dans notre image n'est pas vérifié ici. Voir l'étape 7 de [Reconstruire un environnement existant](../rebuild-existing.md) et la section [Non documenté](#4-non-documente).

## 2. Port binding

Sources : S1 — https://render.com/docs/web-services ; S2 — https://render.com/docs/troubleshooting-deploys.

> « Every Render web service must bind to a port on host 0.0.0.0 to serve HTTP requests. »

> « The default value of PORT is 10000 for all Render web services. You can override this value by setting the environment variable for your service in the Render Dashboard. »

> « If you bind your HTTP server to a different port, Render is usually able to detect and use it. »

> « Render doesn't support IPv6 addresses. »

S2 rappelle : « Bind your HTTP server to 0.0.0.0 and the port specified by the PORT environment variable (defaults to 10000). »

Les ports réservés par Render, inutilisables, sont `18012`, `18013` et `19099` (S1).

### Réglage propre à ce dépôt

Le Dockerfile de l'application définit `HOST=0.0.0.0` et `PORT=4321`, expose le port `4321` et vérifie `/api/health` sur `localhost:4321` dans son `HEALTHCHECK`. Comme Render attend par défaut le port `10000`, configurez explicitement `PORT=4321` dans le Web Service pour aligner le port de routage Render et les réglages de l'image. Si ce port change, mettez aussi à jour et testez le Dockerfile. Source plateforme : [Web Services](https://render.com/docs/web-services).

## 3. Déploiement

Sources : S1 — https://render.com/docs/web-services ; S2 — https://render.com/docs/troubleshooting-deploys ; S3 — https://render.com/docs/health-checks.

- Déploiement automatique : « Render builds and deploys your code with every push to your linked Git branch. » (S1). La documentation parle d'« automatic deploys » et de « manual deploys » ; les services issus d'une image préconstruite « don't support auto-deploys » et doivent être redéployés « manually » (S1).
- Déploiement sans interruption : S1 liste « Zero-downtime deploys » parmi les fonctionnalités. S3 précise le mécanisme : « Render does not immediately start routing traffic to the new instances. » puis « Whenever all of the new instances are passing their health checks at the same time, Render considers the deploy successful and starts routing traffic to the new instances. »
- Échec au démarrage (S2) : « During a deploy, failed health checks prevent new instances from going live. » et « a new instance only starts receiving requests after it starts up successfully and passes health checks. »

Le détail des délais est dans [Health checks](health-checks.md#3-les-trois-fenetres-de-temps).

### Suppression d'un service

Seule la méthode CLI est documentée dans `render.com/docs` — `render services delete <serviceID|serviceName>`. « Without --confirm, this command previews what would be deleted and makes no changes. Pass --confirm to actually delete the service. » Source : [render-web-service-primary.md](../../../research/platforms/render/web-service.md), section 7.

## 4. Non documenté

- Le rôle exact de `Build / Source`, `Build Filters`, `Included Paths`, `Ignored Paths`, `Deploy / Docker Command`, `Deploy Hook`, `Render Subdomain`, `PR Previews` et `Notifications` : non documenté dans les pages consultées.
- Le libellé exact d'un champ de création « Docker build context » : les pages parlent seulement de « Docker build context directory » comme réglage relatif au `rootDir`.
- Ce que `Pre-Deploy Command` peut exécuter dans notre image runtime : non vérifié ici.
- La suppression d'un Web Service depuis le tableau de bord (libellé du bouton, menu, texte de confirmation) : non documentée. Seule la commande CLI est documentée.
- Toute affirmation de réversibilité ou d'irréversibilité d'une suppression de service, ou un délai de grâce : non documentée.

Voir aussi : [Postgres](postgres.md), [Health checks](health-checks.md), [Domaines personnalisés](domains.md), [Reconstruire un environnement existant](../rebuild-existing.md).
