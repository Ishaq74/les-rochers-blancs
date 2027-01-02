# Vercel — build SSR, runtime et stockage

Ce guide qualifie la cible Vercel pour le dépôt actuel. La CI vérifie un build, mais la cible n'est pas encore validée par un smoke test sur un déploiement Vercel réel.

## 1. Sélectionner la cible au build

Le dépôt sélectionne l'adaptateur dans [`astro.config.mjs`](../../../astro.config.mjs) :

- sans `ASTRO_ADAPTER`, il construit le serveur Node standalone dans `dist` ;
- avec `ASTRO_ADAPTER=vercel`, il utilise `@astrojs/vercel` et écrit dans `dist-vercel`.

Dans le projet Vercel, configurez l'environnement de build de production avec :

```text
ASTRO_ADAPTER=vercel
```

La commande de build reste `pnpm build`, sauf si le preset détecté par Vercel indique un réglage différent. La CI confirme le build local avec cette variable ; elle ne prouve pas le comportement du build Vercel hébergé.

## 2. Configurer le projet

1. Importez le dépôt GitHub dans Vercel.
2. Choisissez Astro comme Framework Preset si Vercel ne le détecte pas automatiquement.
3. Laissez le Root Directory à la racine du dépôt.
4. Vérifiez le Build Command et l'Output Directory générés par la détection Astro ; ne remplacez pas manuellement le chemin de sortie sans preuve.
5. Configurez les variables pour l'environnement Production.
6. Redéployez après toute modification des variables : les changements ne s'appliquent pas aux déploiements déjà créés.

## 3. Variables runtime

Configurez les valeurs attendues par l'application :

- `DATABASE_URL` vers une base PostgreSQL distante avec TLS ;
- `BETTER_AUTH_SECRET` avec au moins 32 caractères aléatoires ;
- `SITE_URL` comme origine publique HTTPS exacte ;
- `INVOICE_ISSUER_*` avec l'identité vérifiée de l'émetteur ;
- `SMTP_PROVIDER` et les secrets du fournisseur email réel.

La cible Vercel utilise le runtime de fonctions Node. Configurez la région de fonctions près de la base si l'offre le permet et si cela réduit la latence. Ne laissez pas `SITE_URL` pointer vers le domaine de production dans un déploiement Preview si ce comportement n'est pas souhaité.

## 4. Migrations

Les migrations doivent être exécutées par un processus de maintenance distinct, avec le dépôt et les outils Drizzle disponibles. Ne lancez pas les migrations de schéma à chaque invocation de fonction. Suivez [PostgreSQL et migrations](../shared/database-and-migrations.md).

La CI ne vérifie pas encore un flux de migration depuis Vercel. Il faut qualifier cette étape avant la mise en production.

## 5. Limite majeure : stockage fichiers

Le runtime Node des Vercel Functions a un système de fichiers en lecture seule, avec un espace temporaire `/tmp` limité à 500 MB. Les fichiers de `/tmp` appartiennent à une instance et ne persistent pas après son arrêt. Le runtime Edge ne dispose d'aucun accès au système de fichiers. Ces limites sont confirmées par la documentation Vercel reconsultée le 1er janvier 2027 ([source officielle](https://vercel.com/docs/functions/runtimes#file-system-support), dernière mise à jour affichée : 18 novembre 2026).

L'application utilise `UPLOADS_DIR` et `INVOICE_DOCUMENTS_DIR` pour stocker des fichiers utilisateurs et des documents de facturation. Ces chemins ne doivent pas pointer vers le filesystem local d'une fonction Vercel pour conserver des données durables.

**Conclusion actuelle :** Vercel peut construire l'artefact SSR, mais les flux d'upload et de documents de facturation ne sont pas prêts pour une production complète tant qu'un stockage objet externe n'est pas intégré au code et testé.

Source de plateforme : [Vercel Functions runtimes — file system support](https://vercel.com/docs/functions/runtimes#file-system-support).

## 6. Qualification avant production

- [ ] Build Vercel hébergé terminé.
- [ ] Smoke test du runtime sur le domaine Preview/Production.
- [ ] Authentification et origine de confiance vérifiées.
- [ ] Connexion PostgreSQL testée depuis la région de fonction.
- [ ] Migrations exécutées par une tâche de maintenance dédiée.
- [ ] Envoi d'emails réels vérifié.
- [ ] Stockage objet intégré et utilisé pour uploads et documents de facturation.
- [ ] Sauvegarde et restauration des fichiers testées.

Tant que le stockage objet n'est pas intégré et que le smoke runtime n'a pas été exécuté, présentez Vercel comme une cible de build qualifiée, pas comme une cible de production applicative validée.