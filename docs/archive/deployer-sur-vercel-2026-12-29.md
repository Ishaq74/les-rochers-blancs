> **Archive historique — 29 décembre 2026.** Copie exacte du contenu de `docs/operations/guides/deployer-sur-vercel.md` sur `main` au commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`. Ce document conserve les informations de l'ancienne version, mais ne constitue pas un guide courant. Pour les instructions actuelles, revenir à l'index de [documentation](../README.md) et aux [parcours de déploiement](../deployment/README.md).

---

# Déployer sur Vercel

## Résultat

Le même dépôt produit un artefact Vercel sans toucher au code. Les variables sont définies dans le projet Vercel et le domaine pointe vers le déploiement.

## Ce que ça suppose

Aucune section Learn n'est requise pour commencer. Les concepts sont liés au fil des étapes : [Cible de build](../learn.md#cible-de-build), [Configuration du runtime](../learn.md#configuration-du-runtime), [Plateforme sans serveur](../learn.md#plateforme-sans-serveur), [Stockage persistant](../learn.md#stockage-persistant), [Origine publique](../learn.md#origine-publique) et [Santé et observation](../learn.md#sante-et-observation).

Les libellés Vercel cités ici sont ceux publiés dans `vercel.com/docs`. Le mécanisme exact pour définir [`ASTRO_ADAPTER`](../reference/ASTRO_ADAPTER.md) au build n'est pas documenté dans ces pages ; il n'est pas inventé ici et renvoie à [vercel-primary.md](../../research/vercel-primary.md).

## Étapes

1. **Pousser le code.** Vercel documente le déploiement automatique à chaque push sur la branche de production, `main` par défaut. Voir [Cible de build](../learn.md#cible-de-build).

   ```text
   git push origin main
   ```

2. **Importer le dépôt.** La documentation Vercel cite **New Project**, puis **Deploy**. L'écran permet de choisir le nom du projet, un **Framework Preset**, le **Root Directory**, les **Build Output Settings** et les variables d'environnement. Astro est détecté automatiquement ; la documentation Astro recommande de répondre `N` à « Want to override the settings? ». Voir [Plateforme sans serveur](../learn.md#plateforme-sans-serveur).

   ```text
   # Valeurs vérifiées dans le dépôt, pas des valeurs par défaut Vercel publiées :
   # Framework Preset : Astro
   # Root Directory : racine du dépôt
   ```

3. **Sélectionner la cible au build.** Sans [`ASTRO_ADAPTER`](../reference/ASTRO_ADAPTER.md), `pnpm build` produit le serveur Node standalone et non l'artefact Vercel. La CI vérifie la commande locale suivante ; la méthode exacte pour injecter cette variable dans un projet Vercel n'est pas documentée dans les pages officielles consultées.

   ```text
   ASTRO_ADAPTER=vercel pnpm build
   ```

   Le build Vercel écrit dans `dist-vercel` ; le build Node écrit dans `dist`. Voir [Cible de build](../learn.md#cible-de-build).

4. **Définir les variables du runtime.** Vercel documente les champs **Add Environment Variable**, **Import .env**, et le choix **Config** ou **Secret** pour chaque valeur. Le dépôt exige au minimum [`DATABASE_URL`](../reference/DATABASE_URL.md), [`SITE_URL`](../reference/SITE_URL.md) et [`BETTER_AUTH_SECRET`](../reference/BETTER_AUTH_SECRET.md). Voir [Configuration du runtime](../learn.md#configuration-du-runtime).

   ```text
   DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>:5432/<DB>?sslmode=require
   BETTER_AUTH_SECRET=<SECRET_AU_MOINS_32_CARACTERES>
   SITE_URL=https://<DOMAINE_PUBLIC>
   ```

   [`SITE_URL`](../reference/SITE_URL.md) doit être l'origine publique absolue, en `https` en production, sans chemin ni identifiants. Un changement de variable ne s'applique qu'aux nouveaux déploiements. Ajoute `INVOICE_ISSUER_VAT_ID`, `INVOICE_ISSUER_SIREN`, le provider SMTP réel et toutes ses clés décrites dans `.env.example`. Aucun `TRUSTED_PROXY_IPS` n'est requis : l'adaptateur Vercel fournit l'adresse client issue des en-têtes assainis par la plateforme.

5. **Ajouter le domaine.** Vercel documente **Settings** puis **Domains**, le bouton **Add Existing**, un enregistrement **A** pour un domaine apex, **CNAME** pour un sous-domaine, et un enregistrement **TXT** created at `_vercel`. La valeur CNAME précise est générée par le tableau de bord et n'est pas publiée statiquement. Voir [Origine publique](../learn.md#origine-publique).

   ```text
   # Enregistrements à examiner dans le tableau de bord Vercel :
   # A     -> adresse IP fournie par Vercel pour le domaine apex
   # CNAME -> valeur unique affichée par Vercel pour un sous-domaine
   # TXT   -> _vercel.<DOMAINE> (vérification du domaine)
   ```

6. **Connaître les limites vérifiées.** Le dépôt lit et écrit les uploads et les PDF de facturation sur un système de fichiers local via [`UPLOADS_DIR`](../reference/UPLOADS_DIR.md) et `INVOICE_DOCUMENTS_DIR`. Aucune source consultée ne documente la persistance de ces chemins sur Vercel ni une alternative de stockage : n'active pas la facturation sur cette cible sans stockage externe. La CI ne vérifie que le succès du build Vercel, sans smoke d'exécution. Voir [Stockage persistant](../learn.md#stockage-persistant) et [Santé et observation](../learn.md#sante-et-observation).

   ```text
   # Vérifié en CI : ASTRO_ADAPTER=vercel pnpm build
   # Non vérifié : comportement runtime sur Vercel, persistance des fichiers.
   ```

## Résultat complet

```text
git push origin main

# Dans Vercel : New Project -> importer le dépôt -> Framework Preset Astro -> Deploy
# Définir ASTRO_ADAPTER=vercel au build (méthode non documentée dans les pages officielles)
# Définir au runtime : DATABASE_URL, BETTER_AUTH_SECRET, SITE_URL, SMTP_*
# Settings -> Domains -> Add Existing -> enregistrements A / CNAME / TXT _vercel

# Preuve locale équivalente, exécutée en CI :
ASTRO_ADAPTER=vercel pnpm build
```

Le build est prêt. Avant la mise en ligne, les points non documentés restent à trancher dans [vercel-primary.md](../../research/vercel-primary.md) : valeurs par défaut du preset Astro, injection de [`ASTRO_ADAPTER`](../reference/ASTRO_ADAPTER.md), persistance des fichiers, exécution des migrations et choix de version Node dans le tableau de bord.
