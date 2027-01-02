# Health checks sur Render

Cette page ne rapporte que des faits cités. Les phrases entre guillemets sont reproduites telles quelles, en anglais, depuis les pages officielles. Aucun libellé d'interface n'est ajouté.

## Sources

| Clé | URL officielle |
| --- | --- |
| S1 | https://render.com/docs/health-checks |
| S2 | https://render.com/docs/troubleshooting-deploys |
| S3 | https://render.com/docs/custom-domains |
| S4 | https://render.com/docs/free |

Recherche d'origine : [render-health-primary.md](../../../research/platforms/render/health-checks.md).

## 1. Ce qu'est un health check

Source : S1 — https://render.com/docs/health-checks.

> « Every few seconds, Render sends health checks to each running web service and private service instance to confirm it's healthy and able to receive traffic »

> « Health checks only apply to web services and private services. »

Par défaut, le check est une sonde TCP sur un port ouvert, habituellement le port du serveur HTTP public, « default 10000 ». Les web services peuvent activer un check HTTP. Les private services ne gèrent que le check TCP par défaut.

## 2. Succès, échec et en-tête `Host`

Source : S1 — https://render.com/docs/health-checks.

> « To indicate a healthy instance, your endpoint can respond with any 2xx or 3xx status code. »
> « To indicate an unhealthy instance, your endpoint can respond with any 4xx or 5xx status code. »
> « For [HTTP checks], Render considers a check successful if the instance responds with a 2xx or 3xx status code within five seconds. »
> « In all other cases, Render considers the check failed. »

Le check TCP par défaut suit la même règle de cinq secondes : « Render considers a check successful if the instance accepts the attempted TCP connection within five seconds. »

En-tête `Host` :

> « If your service has any verified custom domains, Render sets one of those domains as the value of the Host header for all HTTP health checks. Otherwise, Render uses the service's onrender.com subdomain. »

Le chemin d'un check HTTP doit « start with a / character ».

## 3. Les trois fenêtres de temps

Source : S1 — https://render.com/docs/health-checks.

1. **Déploiement — 15 minutes.** « If this condition is not met within 15 minutes, Render cancels the deploy and continues routing traffic to your service's existing instances. » La condition est que toutes les nouvelles instances passent leur check en même temps.
2. **Service en cours — 15 secondes.** « If a running service instance fails consecutive health checks for 15 seconds, Render temporarily stops routing traffic to it to give it an opportunity to recover. »
3. **Service en cours — 60 secondes.** « If an instance fails consecutive health checks for 60 seconds, Render automatically [restarts the instance]. »

Ces trois fenêtres sont distinctes. Celle de 15 minutes du plan Free (section 6) est une quatrième fenêtre, sans rapport.

## 4. Les deux messages d'erreur exacts

Source : S2 — https://render.com/docs/troubleshooting-deploys, section *HTTP health check failures*.

> « A custom HTTP health check can fail during startup or while running, emitting an event with one of the following errors: »

| Message exact | Cause documentée |
| --- | --- |
| `HTTP health check failed (timed out after 5 seconds)` | « Your health check timed out. Check your instance's CPU and RAM usage to confirm you're not experiencing memory or CPU exhaustion. We recommend a simple health check, such as a basic database query, to avoid the check itself timing out. » |
| `HTTP health check failed with status code <N>` | « Your health check endpoint returned a status code outside the 2xx to 3xx range. Send a request to the endpoint and confirm the returned status code is healthy. Check your logs to see if there are HTTP error codes. » |

Causes supplémentaires documentées au démarrage (S2, *Startup failures*) : « Slow or blocking database queries or third-party API calls. », « Slow or failing custom health checks. », « CPU exhaustion, which can slow your service's startup. »

Pour un service déjà lancé (S2, *Instance failures*), un redémarrage dû aux health checks peut afficher `connection refused` ou `i/o timeout` ; la documentation demande de vérifier les logs et les métriques.

## 5. Rate limiter et health checks

Source : S2 — https://render.com/docs/troubleshooting-deploys, section *HTTP error codes*, entrée 429.

> « Your application's rate limiter is counting custom health checks, which Render sends every few seconds. »
> « Make sure your rate limiter excludes your custom health check path. »

Un `4xx` est classé comme unhealthy par S1. La documentation ne dit pas qu'un `429` est accepté comme succès.

## 6. Plan Free

Sources : S4 — https://render.com/docs/free ; S2 — https://render.com/docs/troubleshooting-deploys.

> « Render spins down a Free web service that goes 15 minutes without receiving any inbound traffic. This includes both HTTP requests and WebSocket messages from existing connections. »

> « A Free web service spins back up whenever it next receives an HTTP request or new WebSocket connection. This process takes about one minute. Render displays a loading page to connecting browsers while a service is spinning up. »

> « Whenever a service spins down, any changes to its local filesystem are lost. »

> « Render might restart a Free web service at any time. »

Un service Free qui redémarre depuis l'inactif peut afficher un 503 avec une page de chargement (S2). Ce cas n'est pas un health check en échec.

## 7. Retirer un check HTTP personnalisé

Source : S2 — https://render.com/docs/troubleshooting-deploys.

> « If you can't isolate your HTTP health check's repeated failures, consider temporarily removing it to keep your instances running. Render then falls back to the default TCP check. »

Le check de repli est décrit en S1 : « By default, health checks are TCP socket probes to one of your service's open ports. »

Rappel de portabilité (S2) : « Bind your HTTP server to 0.0.0.0 and the port specified by the PORT environment variable (defaults to 10000). » et « Render doesn't support IPv6 addresses. »

## 8. « Waiting for internal health check... »

Cette chaîne exacte n'apparaît dans aucune des quatre pages officielles vérifiées (S1, S2, S3, S4). La forme longue « Waiting for internal health check to return a successful response code at » n'y figure pas non plus. Aucun libellé, bouton ou format de message associé n'est documenté ici.

Preuve : [render-health-primary.md](../../../research/platforms/render/health-checks.md), sections 2 et 7, où cette absence est explicitement constatée. Un message affiché par le tableau de bord ne peut donc pas être attribué à Render sur la base de ces sources.

## Non documenté

- La chaîne « Waiting for internal health check... » et le terme « internal health check ». Les pages parlent de « health checks », de « custom HTTP health checks » et de « default TCP checks ».
- L'intervalle numérique exact entre deux checks. Seule la formulation « Every few seconds » est documentée.
- Le choix déterministe du domaine utilisé comme `Host` quand plusieurs domaines personnalisés sont vérifiés : S1 dit seulement « one of those domains ».
- Tout effet de l'usage du sous-domaine `onrender.com` sur une variable `SITE_URL`, une balise `<link rel="canonical">` ou une URL canonique. Les termes `SITE_URL` et `canonical` sont absents des quatre pages.
- Une exemption automatique des health checks dans un rate limiter applicatif. S2 demande au contraire d'exclure le chemin du check.
- Que Render accepte un `429` comme health check réussi. S1 exige `2xx` ou `3xx`.
- Une cause spécifique à `HTTP health check failed with status code <N>` au-delà de la description du tableau de S2.
- La durée maximale totale d'un déploiement indépendamment des health checks, ni ce qui se passe après l'annulation dans les 15 minutes, en dehors du maintien du trafic sur les instances existantes et de la notification.

Voir aussi : [Web Service](web-service.md), [Domaines personnalisés](domains.md), [Reconstruire depuis zéro](../README.md).
