# Limites connues

Liste honnête des points non vérifiés ou absents du dépôt. Une phrase par point, avec sa source.

- Le dépôt ne contient aucun `render.yaml` : toute la configuration est faite dans le tableau de bord Render. Source : [learn.md](../operations/learn.md) et absence de fichier à la racine du dépôt.
- `.env.render` est ignoré par Git et exclu du build Docker par `.dockerignore` (motif `.env.*`, avec seule exception `!.env.example`), donc il n'entre jamais dans l'image. Source : [.gitignore](../../.gitignore), [.dockerignore](../../.dockerignore), [Dockerfile](../../Dockerfile).
- Il n'y a ni APM ni suivi d'erreurs centralisé : la télémétrie Astro et le notificateur pnpm sont désactivés. Source : [learn.md](../operations/learn.md#santé-et-observation) et [README.md](../../README.md).
- Aucun chemin de migration pré-déploiement n'est vérifié dans l'image runtime : elle ne contient ni `drizzle/`, ni `drizzle-kit`, ni `drizzle.config.ts`. Source : [Dockerfile](../../Dockerfile), cible `runtime`, et [Reconstruire depuis zéro](from-zero.md).
- La chaîne exacte « Waiting for internal health check... » n'est documentée dans aucune des quatre pages officielles consultées. Source : [render-health-primary.md](../research/render-health-primary.md), sections 2 et 7.
- Les trois validations officielles (XSD CII, Schematron EN 16931 via Saxon, PDF/A-3b via VeraPDF) passent quand les outils sont configurés, mais `conformanceClaimed` reste `false` : aucune conformité NF525/NF203 n'est revendiquée. Source : [french-invoicing-compliance.md](../research/french-invoicing-compliance.md).
- La syntaxe du `Caddyfile` est validée localement avec `caddy 2.11.9`, mais le contrôle `curl -I` sur l'hôte de production reste à faire. Source : [README.md](../../README.md).
- Les valeurs légales du seed viennent de sources publiques (INSEE/RNE via societe.com et le site officiel) et doivent être confirmées par le propriétaire ; le fichier de seed porte la mention « aucune conformité légale n'est certifiée ici ». Source : [02-site-settings.data.ts](../../src/database/data/02-site-settings.data.ts) et [README.md](../../README.md).

Voir aussi : [Reconstruire depuis zéro](from-zero.md), [Vérification](verification.md), [docs/onrender](../onrender/README.md).
