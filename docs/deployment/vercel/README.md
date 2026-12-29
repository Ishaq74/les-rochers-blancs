# Déployer sur Vercel

- [Guide actuel Vercel](../../operations/guides/deployer-sur-vercel.md)
- [Recherche et sources Vercel](../../research/vercel-primary.md)
- [Limites connues](../known-limits.md)
- [Vérification](../verification.md)

## État de qualification

La CI vérifie un build Vercel. Cela ne valide pas le runtime déployé, les migrations, l'authentification, les uploads ni les PDF de facturation. Le système de fichiers local n'est pas un stockage persistant adapté à une fonction serverless ; les fichiers utilisateurs nécessitent un stockage externe conçu pour cet usage.

Avant de présenter Vercel comme une cible de production validée, il faut exécuter un smoke test sur un déploiement réel, vérifier le chemin de migration et tester les opérations de lecture/écriture des fichiers avec le stockage externe retenu.