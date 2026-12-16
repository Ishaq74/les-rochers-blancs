---
name: onrender-from-zero
description: Reconstruire l'environnement Render (Postgres + Web Service) depuis zéro, étape par étape, avec des libellés vérifiés uniquement.
disable-model-invocation: true
---

# Onrender : repartir de zéro

Cette procédure sert quand l'environnement Render doit être supprimé puis recréé. Elle ne contient aucun libellé d'interface inventé : chaque nom de champ ou de bouton vient des docs officielles `render.com/docs` ou de la capture du tableau de bord faite par le propriétaire.

## Étapes

1. Lis `docs/deployment/from-zero.md` et `docs/onrender/README.md` avant toute action.
   **Critère :** tu connais l'ordre des étapes et tu sais quelles valeurs sont secrètes.

2. Lance l'assistant interactif avec le fichier d'environnement Render :

   ```bash
   ENV_FILE=.env.render bash scripts/onrender-from-zero.sh
   ```

   Il ouvre les URL, demande chaque valeur, cache les secrets et écrit les valeurs dans `.env.render`.
   **Critère :** le résumé final `Setup complete` s'affiche, ou tu sais exactement quelles valeurs restent à poser à la main.

3. Exécute les vérifications de `docs/deployment/verification.md` : `pnpm check:migrations`, `pnpm check`, `pnpm build`, `node scripts/prod-smoke.mjs`, puis les contrôles publics `/api/health`, `/fr/legal`, `/sitemap-index.xml` et `/robots.txt`.
   **Critère :** chaque commande passe et chaque contrôle public renvoie le code attendu.

4. Si un libellé d'interface ou une valeur manque dans les docs, arrête-toi et demande au propriétaire. N'imagine ni bouton, ni menu, ni variable d'environnement injectée automatiquement.
   **Critère :** aucune affirmation n'est faite en dehors des sources citées.
