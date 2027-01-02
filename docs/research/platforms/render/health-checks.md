> Déplacé depuis `docs/research/render-health-primary.md` lors de la réorganisation documentaire. Le contenu de recherche est conservé ; vérifier la date et les sources avant toute réutilisation opérationnelle.

# Render : health checks, messages d'erreur exacts et domaines personnalisés

Date : 2026-12-16. Question : pour une reconstruction « from zero » et pour diagnostiquer un déploiement Render bloqué sur « Waiting for internal health check », que disent **exactement** les docs officielles de Render ? Périmètre : recherche uniquement — aucun code, configuration, commit ni modification hors de ce fichier.

**Revalidation ciblée du 2027-01-01 :** les pages officielles [Health Checks](https://render.com/docs/health-checks) et [Troubleshooting Your Deploy](https://render.com/docs/troubleshooting-deploys) ont été reconsultées. Elles confirment les éléments centraux de cette note : health check HTTP réussi en `2xx`/`3xx` sous cinq secondes, distinction entre nouveau déploiement et instance déjà en service, et exclusion du chemin de health check d'un rate limiter applicatif qui pourrait compter ces requêtes. Les autres détails historiques du plan Free, des domaines et de l'interface restent à revérifier avant une action sur le dashboard.

Sources : pages **primaires** uniquement, sur `render.com/docs`. Chaque affirmation ci-dessous est rattachée à une source et cite une phrase **verbatim** (traduction française uniquement dans les commentaires, jamais à la place de la citation). Les pages ont été lues en rendu Markdown ; les URL `/docs/<page>.md` servent le même corps de documentation que les URL `/docs/<page>` indiquées.

## Liste des sources

| Clé | Source primaire | Ce que ça couvre |
| --- | --- | --- |
| [S1](https://render.com/docs/health-checks) | `https://render.com/docs/health-checks` | Fonctionnement des health checks TCP/HTTP, plage de succès, délai de 5 s, `Host`, nouveaux déplois vs service en cours, fenêtre de 15 minutes |
| [S2](https://render.com/docs/troubleshooting-deploys) | `https://render.com/docs/troubleshooting-deploys` | Section *Health check errors*, chaînes d'erreur exactes, section *HTTP error codes* (400/404/429/500/502/503), *Startup failures*, *Instance failures* |
| [S3](https://render.com/docs/custom-domains) | `https://render.com/docs/custom-domains` | Ajout et vérification d'un domaine personnalisé, certificats TLS, désactivation du sous-domaine `onrender.com` |
| [S4](https://render.com/docs/free.md) | `https://render.com/docs/free.md` | Limites du plan Free qui affectent déplois et health checks (spin down, heures, bande passante, pipeline minutes, redémarrages) |

---

## 1. Fonctionnement des health checks HTTP

**Fréquence.** [S1](https://render.com/docs/health-checks) :

> "Every few seconds, Render sends *health checks* to each running web service and private service instance to confirm it's healthy and able to receive traffic:"

Le glossaire de [S2](https://render.com/docs/troubleshooting-deploys) confirme la même fréquence sans la chiffrer :

> "A request that Render sends every few seconds to verify a web or private service instance is healthy and able to receive traffic."

**Ce qui est vérifié.** [S1](https://render.com/docs/health-checks) :

> "Render runs health checks on:"
> "- *Newly deployed instances* to confirm they start successfully and are ready to receive traffic."
> "- *Running instances* to confirm they're still responsive, automatically restarting them if they're not."

> "Health checks only apply to web services and private services."

> "By default, health checks are TCP socket probes to one of your service's open ports. For web services, this is usually the port of your public-facing HTTP server (default `10000`)."

> "Web services can enable HTTP health checks to determine application-level readiness. Private services only support default TCP checks."

**Plage de succès exacte (HTTP).** [S1](https://render.com/docs/health-checks) :

> "To indicate a healthy instance, your endpoint can respond with any `2xx` or `3xx` status code."

> "To indicate an unhealthy instance, your endpoint can respond with any `4xx` or `5xx` status code."

> "For [HTTP checks],* Render considers a check successful if the instance responds with a `2xx` or `3xx` status code within five seconds."

> "In all other cases, Render considers the check failed."

Succès donc : **`2xx` ou `3xx`** ; échec : tout le reste, avec un délai de **cinq secondes**. Le check TCP par défaut a le même délai [S1](https://render.com/docs/health-checks) :

> "For default TCP checks,* Render considers a check successful if the instance accepts the attempted TCP connection within five seconds."

**En-tête `Host` sans domaine personnalisé vérifié.** [S1](https://render.com/docs/health-checks) :

> "If your service has any verified custom domains, Render sets one of those domains as the value of the `Host` header for all HTTP health checks. Otherwise, Render uses the service's `onrender.com` subdomain."

**Nouveau déploiement — fenêtre de 15 minutes.** [S1](https://render.com/docs/health-checks) :

> "Whenever you deploy a new version of your service, Render does _not_ immediately start routing traffic to the new instances. Instead, Render starts sending them health checks:"

> "Whenever _all_ of the new instances are passing their health checks _at the same time_, Render considers the deploy successful and starts routing traffic to the new instances."

> "If this condition is not met within 15 minutes, Render cancels the deploy and continues routing traffic to your service's existing instances."

> "In this case, Render [notifies you] according to your settings."

[S2](https://render.com/docs/troubleshooting-deploys) confirme le côté déploiement :

> "*During a deploy*, failed health checks prevent new instances from going live. See Startup failures."

et, dans *Startup failures* :

> "For web and private services, a new instance only starts receiving requests after it starts up successfully _and_ passes health checks."

**Service en cours d'exécution (délais distincts).** [S1](https://render.com/docs/health-checks) :

> "If a running service instance fails consecutive health checks for 15 seconds, Render temporarily stops routing traffic to it to give it an opportunity to recover."

> "If your service has other instances that are healthy, Render continues routing traffic to them."

> "If an instance fails consecutive health checks for 60 seconds, Render automatically [restarts the instance]."

> "In this case, Render [notifies you] according to your settings."

Attention : les **15 minutes** du déploiement, les **15 secondes** d'arrêt du routage et les **60 secondes** de redémarrage sont trois fenêtres distinctes. Les 15 minutes de spin down du plan Free (§5) sont une quatrième fenêtre, sans rapport.

**Configuration du check HTTP.** [S1](https://render.com/docs/health-checks) donne deux moyens documentés :

> "Specify a path starting with a `/` character."

et pour un Blueprint :

> "In your Blueprint YAML file, add the [`healthCheckPath`] field to your web service's definition:"

---

## 2. Chaînes d'erreur exactes et causes documentées

Section *HTTP health check failures* de [S2](https://render.com/docs/troubleshooting-deploys) — introduction verbatim :

> "A custom HTTP health check can fail during startup or while running, emitting an event with one of the following errors:"

| Chaîne exacte (verbatim) | Description documentée (verbatim) | Source |
| --- | --- | --- |
| `HTTP health check failed (timed out after 5 seconds)` | "Your health check timed out. Check your instance's CPU and RAM usage to confirm you're not experiencing [memory] or [CPU exhaustion]. We recommend a simple health check, such as a basic database query, to avoid the check itself timing out." | [S2](https://render.com/docs/troubleshooting-deploys), *Health check errors → HTTP health check failures* |
| `HTTP health check failed with status code <N>` | "Your health check endpoint returned a status code outside the `2xx` to `3xx` range. Send a request to the endpoint and confirm the returned status code is healthy. Check your logs to see if there are [HTTP error codes]." | [S2](https://render.com/docs/troubleshooting-deploys), même tableau |

Causes supplémentaires documentées pour un échec au démarrage (`Timed out`) dans *Startup failures* de [S2](https://render.com/docs/troubleshooting-deploys) :

> "Your instance was not ready before the deploy timed out. Common causes include:"
> "- Slow or blocking database queries or third-party API calls."
> "- Slow or failing custom health checks."
> "- [CPU exhaustion], which can slow your service's startup."

Pour un service déjà lancé, *Instance failures* de [S2](https://render.com/docs/troubleshooting-deploys) :

> "If your service restarts due to health check failures, the event can include `connection refused` or `i/o timeout` errors. To determine the cause of the error:"
> "- [Check your logs] before the failure for crashes, timeouts, or API and database errors."
> "- [Check your service metrics] to ensure you're not experiencing [memory] or [CPU exhaustion]."

Et sur le code de sortie 137 [S2](https://render.com/docs/troubleshooting-deploys) :

> "Your service did not shut down gracefully when Render restarted it because of repeated health check failures."

**« Waiting for internal health check... » : NON documenté.** Aucune des quatre pages ne contient l'expression `Waiting for internal health check`, ni `internal health check`, ni `Waiting for internal health check to return a successful response code at`, ni un format d'horodatage associé. Voir §7. Ce libellé ne doit donc pas être attribué à Render sur la base de ces sources.

---

## 3. Rate limiter, health checks comptés et réponses 429

Section *HTTP error codes* de [S2](https://render.com/docs/troubleshooting-deploys), entrée 429 — phrases exactes :

> "Your service is rejecting requests due to rate limiting. Common causes include:"

> "A third-party API is rate limiting your service's outbound requests."

> "This is outside of Render's control. Consult the third party's documentation for guidance."

> "Render is rate limiting inbound requests to your service. This can occur if:"

> "Render is mitigating a [DDoS attack]."

> "Your service is hitting Render's rate limits for inbound traffic, which are significantly lower for [free services]."

> "Render's [REST API] is rate limiting your requests."

> "See the [API reference] for details."

> "Your application's rate limiter is counting custom health checks, which Render sends every few seconds."

> "Make sure your rate limiter excludes your custom health check path."

Donc : Render documente explicitement que **le rate limiter de l'application peut compter les health checks personnalisés** (envoyés « every few seconds ») et recommande d'exclure le chemin du health check. Il n'est pas documenté ici que les health checks sont exemptés automatiquement, ni qu'un 429 est accepté comme succès (au contraire : [S1](https://render.com/docs/health-checks) classe tout `4xx` comme unhealthy et [S2](https://render.com/docs/troubleshooting-deploys) donne `HTTP health check failed with status code <N>` pour un code hors `2xx`–`3xx`).

Les autres codes de la section *HTTP error codes* [S2](https://render.com/docs/troubleshooting-deploys), utiles pour distinguer la cause d'un `status code <N>` :

- 400 : "A `400` error also occurs when a Django app doesn't include its associated [custom domain] in its [`ALLOWED_HOSTS` setting]."
- 404 : "A service has [disabled] its `*.onrender.com` subdomain." et "A web service or static site has misconfigured routing, or there isn't a route matching a request's path."
- 500 : "An uncaught exception while responding to a request, causing your service to crash or restart."
- 502 : "Your service's only instance is failing repeated health checks. See Health check errors." et "A new [custom domain] isn't redirecting to a web service yet. DNS changes usually propagate in a few minutes, but can take up to an hour."
- 503 : "A [free service] is spinning up from idle. Render displays a loading page while your service starts, and deploy logs appear once the spin-up is complete." et "You suspended the service, or Render suspended it due to billing, platform, or [free plan limits]."

---

## 4. Domaines personnalisés

**Principe et conservation du sous-domaine Render** [S3](https://render.com/docs/custom-domains) :

> "You can apply your own custom domains to Render web services and static sites. Services with a custom domain also keep their `onrender.com` subdomain."

> "Render automatically creates and renews TLS certificates for all custom domains, including [wildcard domains]. All HTTP traffic to a custom domain is automatically redirected to HTTPS."

**Les trois étapes exactes** [S3](https://render.com/docs/custom-domains) :

> "You add a custom domain in three steps:"
> "1. [Add your domain in the Render Dashboard]."
> "2. [Configure DNS] with your domain's provider."
> "3. [Verify your domain] in the Render Dashboard."

**Étape 1 — ajout** [S3](https://render.com/docs/custom-domains) :

> "In the [Render Dashboard], select the service that will use your custom domain."

> "Only web services and static sites support custom domains."

> "Open the service's *Settings* page and scroll down to the *Custom Domains* section:"

> "Click *+ Add Custom Domain* and provide your custom domain name."

> "Click *Save*. Your custom domain now appears in the list:"

> "*If you add a `www` subdomain* (e.g., `www.example.org`), Render automatically adds the corresponding root domain and redirects it to the `www` subdomain."

> "*If you add a root domain* (e.g., `example.org`), Render automatically adds the corresponding `www` subdomain and redirects it to the root domain."

> "*Your domain does not yet point to your service!* Next, you'll [configure DNS]."

Note Unicode [S3](https://render.com/docs/custom-domains) : "*If your domain includes Unicode characters,* first convert it to Punycode with a tool like [Punycoder]."

**Étape 2 — DNS** [S3](https://render.com/docs/custom-domains) :

> "*Remove any `AAAA` records from your domain while configuring DNS.*"

> "`AAAA` records map to an IPv6 address, and Render uses IPv4. These records can cause unexpected behavior for your custom domain."

> "Log in to your custom domain's DNS provider (such as Cloudflare, Namecheap, or GoDaddy)."

> "Navigate to the DNS settings for your domain."

> "Add DNS records for your domain based on your provider, then return here:"

> "Return to the Render Dashboard and [verify your domain]."

**Étape 3 — vérification** [S3](https://render.com/docs/custom-domains) :

> "Return to your service's *Custom Domains* settings in the [Render Dashboard]:"

> "Click the *Verify* button next to your custom domain."

> "If verification fails, your DNS settings might not have propagated yet. Wait a few minutes and try again. See also [Speeding up domain verification]."

> "If verification succeeds, Render issues a TLS certificate for your domain and updates the verification status:"

> "Try visiting your custom domain in a browser."

> "If you see a *502 Bad Gateway* error, Render might still be updating routing rules for your service. Wait a few minutes and try again."

> "When your custom domain loads successfully, you're good to go!"

**Si l'on utilise le sous-domaine `onrender.com` au lieu d'un domaine vérifié.** Deux faits documentés seulement [S1](https://render.com/docs/health-checks), [S3](https://render.com/docs/custom-domains) :

- [S1](https://render.com/docs/health-checks) : "Otherwise, Render uses the service's `onrender.com` subdomain." — c'est l'en-tête `Host` des health checks HTTP en l'absence de domaine vérifié.
- [S3](https://render.com/docs/custom-domains) : "If your service has at least one custom domain, you can disable the service's default `onrender.com` subdomain. After you do, your service is reachable exclusively at its custom domain(s)." et "After you disable your `onrender.com` subdomain, all requests to it receive a 404 response. These requests do _not_ reach your service. You can re-enable the subdomain at any time."

Aucune des quatre pages ne parle de `SITE_URL`, de balise canonique, ni de l'effet du choix du sous-domaine `onrender.com` sur une URL canonique. Voir §7.

---

## 5. Faits du plan Free qui affectent déplois / health checks

Exclusivement les faits documentés dans [S4](https://render.com/docs/free.md) (et [S2](https://render.com/docs/troubleshooting-deploys) pour le 503) :

> "Web services and static sites count against your monthly included amounts of outbound bandwidth and pipeline minutes."

> "Render *spins down* a Free web service that goes 15 minutes without receiving any inbound traffic. This includes both HTTP requests and WebSocket messages from existing connections."

> "A Free web service spins back _up_ whenever it next receives an HTTP request or new WebSocket connection. This process takes about one minute. Render displays a loading page to connecting browsers while a service is spinning up."

> "Whenever a service spins down, any changes to its local filesystem are lost (see Local files lost on redeploy)."

> "Render grants *750 Free instance hours* to each workspace per calendar month:"

> "A Free web service consumes these hours as long as it's running ([spun-down services] don't consume Free instance hours)."

> "If you consume all of your Free instance hours during a given month, Render *suspends* all of your Free web services until the start of the next month."

> "If you consume all of your outbound bandwidth during a given month, Render bills you for a supplementary amount."

> "If you haven't added a payment method, Render instead suspends all of your Free services for the remainder of the month."

> "If you consume all of your build pipeline minutes during a given month, Render bills you for a supplementary amount (unless you've reached your [spend limit])."

> "If you haven't added a payment method or you reach your spend limit, Render instead disables all new builds for your workspace for the remainder of the month."

> "In this case, your services remain active using their existing build artifacts."

> "Render might restart a Free web service at any time."

> "Free web services don't support the following features of paid compute plans: Scaling beyond a single instance"

Les domaines personnalisés sont supportés en Free [S4](https://render.com/docs/free.md) : "Free web services support many (but not all) features available to web services on paid compute plans. Supported features include: [Custom domains]".

Côté diagnostic, [S2](https://render.com/docs/troubleshooting-deploys) associé au 503 : "A [free service] is spinning up from idle. Render displays a loading page while your service starts, and deploy logs appear once the spin-up is complete." — à ne pas confondre avec un health check en échec.

---

## 6. Retirer un health check personnalisé : recommandation et repli

Recommandation exacte, à la fin de *HTTP health check failures* de [S2](https://render.com/docs/troubleshooting-deploys) :

> "If you can't isolate your HTTP health check's repeated failures, consider temporarily removing it to keep your instances running. Render then falls back to the default TCP check."

Le check de repli documenté est donc le **check TCP par défaut**, décrit dans [S1](https://render.com/docs/health-checks) :

> "By default, health checks are TCP socket probes to one of your service's open ports. For web services, this is usually the port of your public-facing HTTP server (default `10000`)."

Rappel de portabilité [S2](https://render.com/docs/troubleshooting-deploys), pertinent avant de retirer un check HTTP :

> "Bind your HTTP server to `0.0.0.0` and the port specified by the `PORT` environment variable (defaults to `10000`)."

> "Render doesn't support IPv6 addresses."

---

## 7. Non documenté ici :

- **Non documenté ici :** la chaîne exacte « Waiting for internal health check... ». Elle n'apparaît dans aucune des quatre pages ; la forme longue « Waiting for internal health check to return a successful response code at » n'y figure pas non plus, avec ou sans horodatage. Aucun libellé, bouton ou format de message associé n'est documenté ici : ne pas en inventer.
- **Non documenté ici :** le terme « internal health check » lui-même et sa définition. Les docs parlent de « health checks », de « custom HTTP health checks » et de « default TCP checks ».
- **Non documenté ici :** l'intervalle numérique exact entre deux health checks. Seule la formulation « Every few seconds » est documentée [S1](https://render.com/docs/health-checks) ; aucun nombre de secondes n'est donné.
- **Non documenté ici :** le choix déterministe du domaine utilisé comme `Host` quand plusieurs domaines personnalisés sont vérifiés : [S1](https://render.com/docs/health-checks) dit seulement « one of those domains ».
- **Non documenté ici :** tout effet de l'usage du sous-domaine `onrender.com` (au lieu d'un domaine personnalisé) sur une variable `SITE_URL`, une balise `<link rel="canonical">`, une URL canonique ou un objet `siteUrl`. Les termes `SITE_URL` et `canonical` sont absents des quatre pages. Seuls les faits du §4 sont documentés.
- **Non documenté ici :** une exemption automatique des health checks dans un rate limiter applicatif ; [S2](https://render.com/docs/troubleshooting-deploys) demande au contraire « Make sure your rate limiter excludes your custom health check path. »
- **Non documenté ici :** que Render accepte un `429` comme health check réussi ; [S1](https://render.com/docs/health-checks) exige `2xx`/`3xx`.
- **Non documenté ici :** une cause_list spécifique à « HTTP health check failed with status code <N> » au-delà de la description du tableau [S2](https://render.com/docs/troubleshooting-deploys) ; les causes possibles de codes HTTP sont documentées dans la section séparée *HTTP error codes* (§3).
- **Non documenté ici :** la durée maximale totale d'un déploiement indépendamment des health checks, ni ce qui se passe après l'annulation du déploiement dans les 15 minutes en dehors de « continues routing traffic to your service's existing instances » et de la notification [S1](https://render.com/docs/health-checks).
