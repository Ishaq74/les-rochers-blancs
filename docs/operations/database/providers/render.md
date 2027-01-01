# Vérifier la base Render

Cette procédure confirme que le service peut joindre PostgreSQL et que son origine publique est configurée. Elle ne remplace pas le contrôle de l'interface Render ni un test fonctionnel complet.

## Étapes

1. Dans l'environnement du Web Service Render, vérifiez que `DATABASE_URL` utilise l'URL interne de la base si elle est dans le même workspace et la même région. Utilisez `?sslmode=require` ; ne publiez jamais la chaîne de connexion.
2. Lancez `pnpm db:check` depuis un environnement qui possède les dépendances et la `DATABASE_URL` de la base Render. La commande affiche l'hôte, la base, l'utilisateur et le nombre de tables publiques ; elle ne révèle pas le mot de passe.
3. Vérifiez que `SITE_URL` est défini avec l'origine publique HTTPS. `BETTER_AUTH_URL` n'est qu'un alias de compatibilité lu lorsque `SITE_URL` est absent ; ne le configurez pas comme source principale.
4. Vérifiez le corps du health check depuis l'extérieur :

```bash
curl -fsS https://<DOMAINE_PUBLIC>/api/health
```

5. Pour examiner les en-têtes HTTP, utilisez une requête HEAD distincte :

```bash
curl -sSI https://<DOMAINE_PUBLIC>/api/health
```

## Résultat attendu

Le contrôle SQL se connecte à la base et le health check renvoie un statut 2xx avec un corps de type `{"status":"ok"}`. Un statut 200 ne prouve pas que les emails, uploads ou factures fonctionnent ; vérifiez ces parcours séparément.

Références : [Configuration commune](../../../deployment/shared/configuration.md), [Postgres Render](../../../deployment/render/reference/postgres.md), [Health checks Render](../../../deployment/render/reference/health-checks.md).

## Anciennes sections — compatibilité

## Ce que ça suppose

Voir [Étapes](#etapes).

## Résultat complet

Voir [Résultat attendu](#resultat-attendu).