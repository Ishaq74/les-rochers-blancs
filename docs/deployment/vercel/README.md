# Déployer sur Vercel

- [Première configuration](first-install.md) — préparation du projet et build SSR, avec les limites actuelles du runtime.
- [Build SSR, runtime et stockage](runtime-and-storage.md) — configuration, variables, migrations et limites filesystem.
- [Recherche et sources Vercel](../../research/platforms/vercel/primary-sources.md).
- [Limites connues](../known-limits.md).
- [Vérification](../verification.md).

## État de qualification

La CI vérifie le build Vercel, mais ne lance pas de smoke test sur un déploiement réel. Le runtime Node des Vercel Functions a un système de fichiers en lecture seule et un répertoire `/tmp` temporaire ; les uploads et documents de facturation nécessitent un stockage objet externe intégré à l'application.

Tant que le stockage externe n'est pas implémenté et testé, Vercel est une cible de build SSR, pas une cible de production complète qualifiée.
