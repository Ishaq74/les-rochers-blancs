# Domaines personnalisés sur Render

Cette page ne rapporte que des faits cités. Les phrases entre guillemets sont reproduites telles quelles, en anglais, depuis les pages officielles. Aucun libellé d'interface n'est ajouté.

## Sources

| Clé | URL officielle |
| --- | --- |
| S1 | https://render.com/docs/custom-domains |
| S2 | https://render.com/docs/health-checks |

Recherche d'origine : [render-health-primary.md](../../../research/platforms/render/health-checks.md), sections 4 et 7.

## Principe et certificats TLS

Source : S1 — https://render.com/docs/custom-domains.

> « You can apply your own custom domains to Render web services and static sites. Services with a custom domain also keep their onrender.com subdomain. »

> « Render automatically creates and renews TLS certificates for all custom domains, including wildcard domains. All HTTP traffic to a custom domain is automatically redirected to HTTPS. »

> « Only web services and static sites support custom domains. »

## Les trois étapes

Source : S1 — https://render.com/docs/custom-domains.

> « You add a custom domain in three steps: »
> « 1. Add your domain in the Render Dashboard. »
> « 2. Configure DNS with your domain's provider. »
> « 3. Verify your domain in the Render Dashboard. »

### Étape 1 — ajouter le domaine

> « Open the service's Settings page and scroll down to the Custom Domains section: »
> « Click + Add Custom Domain and provide your custom domain name. »
> « Click Save. Your custom domain now appears in the list: »

Documentation complémentaire :

- « If you add a www subdomain », Render ajoute le domaine racine correspondant et le redirige vers `www`.
- « If you add a root domain », Render ajoute le sous-domaine `www` correspondant et le redirige vers le domaine racine.
- « Your domain does not yet point to your service! » Le DNS reste à configurer.
- « If your domain includes Unicode characters », la documentation demande de la convertir en Punycode.

### Étape 2 — DNS

> « Remove any AAAA records from your domain while configuring DNS. »
> « AAAA records map to an IPv6 address, and Render uses IPv4. These records can cause unexpected behavior for your custom domain. »

La documentation demande de se connecter chez le fournisseur DNS, d'ajouter les enregistrements, puis de revenir dans le tableau de bord pour vérifier le domaine.

### Étape 3 — vérifier

> « Click the Verify button next to your custom domain. »
> « If verification fails, your DNS settings might not have propagated yet. Wait a few minutes and try again. »
> « If verification succeeds, Render issues a TLS certificate for your domain and updates the verification status: »

La documentation ajoute : « Try visiting your custom domain in a browser. » Si la page affiche « 502 Bad Gateway », « Render might still be updating routing rules for your service. Wait a few minutes and try again. »

## Sous-domaine `onrender.com`

Sources : S1 — https://render.com/docs/custom-domains ; S2 — https://render.com/docs/health-checks.

> « If your service has at least one custom domain, you can disable the service's default onrender.com subdomain. After you do, your service is reachable exclusively at its custom domain(s). »

> « After you disable your onrender.com subdomain, all requests to it receive a 404 response. These requests do not reach your service. You can re-enable the subdomain at any time. »

Pour les health checks HTTP, S2 énonce : « If your service has any verified custom domains, Render sets one of those domains as the value of the Host header for all HTTP health checks. Otherwise, Render uses the service's onrender.com subdomain. »

## Non documenté

Les termes `SITE_URL`, `canonical`, `<link rel="canonical">` et `siteUrl` sont absents des quatre pages officielles consultées. Aucun effet du choix du sous-domaine `onrender.com` sur une URL canonique n'est documenté ici. Le choix déterministe du domaine utilisé comme `Host` quand plusieurs domaines sont vérifiés n'est pas documenté : S2 dit seulement « one of those domains ».

Voir aussi : [Web Service](web-service.md), [Health checks](health-checks.md), [Reconstruire depuis zéro](../README.md).
