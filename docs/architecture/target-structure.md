# Arborescence cible — pattern final et évolution

## État actuel

`src/` contient (comptage des blobs Git sur `main` au commit `d9ac65dfb2a4c9ebea9b93dd915232772b58b116`, inventaire effectué le 29 décembre 2026) : `core` 34 fichiers, `modules` 223 (14 modules), `components` 263, `pages` 41 et `database/data` 32. Il n'existe **plus** de dossier `src/lib` : ses anciens fichiers (`settings.ts`, `uploads.ts`, `i18n.ts`) ont été déplacés dans `src/core/` et sont référencés sous ce chemin partout dans le dépôt. Ces nombres sont un instantané de l'arborescence, pas un contrat architectural.

Les quatorze modules de domaine sont `account`, `blog`, `booking`, `contact`, `content`, `dashboard`, `gallery`, `guest-records`, `hotel`, `invoicing`, `media`, `restaurant`, `reviews`, `settings`. Les contrats partagés vivent dans `src/core`. Le registre d'actions est un adapter unique dans `src/actions/index.ts`. L'ADR 0006 décrit le pattern cible et précède l'ajout des modules `account`, `invoicing` et `settings`.

La migration des sections de page est aboutie : elles vivent sous `src/modules/<domain>/components/sections/`. Par exemple, `AboutSection.astro` appartient au module `content`, dans `src/modules/content/components/sections/`. Les composants partagés ne contiennent donc aucun dossier transversal de sections de domaine.

## Pattern final

Un concept = un propriétaire = un seam. Les dossiers ne décrivent que des rôles, jamais des techniques.

```text
src/
├── core/                       # contrats + implémentations partagés, aucun domaine
│   ├── modules.ts              # contrat de module (définition, capacités dérivées)
│   ├── localized-read.ts       # seam de lecture localisée
│   ├── public-read.ts          # seam de lecture publique
│   ├── admin-table.ts          # seam du Tableau d'administration
│   ├── presentation.ts         # résolution du Mode de vue public
│   ├── engagement/             # bindings client partagés (actions, progression, statuts)
│   └── seo.ts                  # canonical, hreflang, enveloppe JSON-LD
├── modules/<domain>/           # un domaine, un module, un propriétaire
│   ├── module.ts               # identité, capacités dérivées, présentations
│   ├── domain/                 # types et règles du domaine
│   ├── schema/ validation/     # contrat de données
│   ├── actions/                # écritures (seam d'action)
│   ├── loaders/                # lectures publiques ET admin
│   ├── i18n/ seo/              # vocabulaire et métadonnées du domaine
│   ├── admin/                  # un seul descripteur admin par domaine
│   └── components/
│       ├── cards/ lists/ single/ ui/   # présentations publiques
│       ├── sections/                   # sections de page possédées par le domaine
│       └── admin/                      # présentation admin du domaine
├── components/
│   ├── starwind/               # primitives neutres uniquement (aucun domaine)
│   ├── engagement/             # coquilles neutres : partage, réactions, tableau, recherche, lecture
│   ├── admin/                  # DataView partagé + adaptateurs AdminTable
│   └── layout/ seo/            # adaptateurs de mise en page et de métadonnées
├── pages/
│   ├── [lang]/                 # adaptateurs publics : loader de domaine + composant de module
│   └── admin/                  # adaptateurs admin : loader + descripteur + AdminTable/DataView
├── actions/index.ts            # registre d'actions uniquement, zéro implémentation
├── db/schema.ts                # unique source de schéma
├── database/data/              # données de seed numérotées, ordre dans manifest.ts
└── auth/ db/ i18n/ layouts/ styles/ assets/   # infrastructure et données, aucun domaine
```

Règles du pattern :

- **Aucun SQL hors des loaders du domaine propriétaire.** Une présentation ne fait pas de `db.select`.
- **Aucun markup de domaine dans une page.** La page orchestre, elle ne construit ni lignes ni cellules.
- **Un seul descripteur admin par domaine**, dans `admin/` ; il alimente le module `core/admin-table`, puis `AdminTable` adapte ce modèle à `DataView`.
- **Une seule présentation admin par concept**, composée avec `DataView`. Le Gallery possède la sienne ; hôtel et restaurant ne la dupliquent pas.
- **Pas de wrapper purement transmetteur.** Si un composant ne fait que passer un `kind`, le passage se fait à l'appelant.
- **Un seul propriétaire de l'ordre** des sections publiques et des ressources admin : le registre de `core`.
- **Le test passe par le même seam que l'appelant.** Un test de module n'atteint pas l'implémentation privée.
- **Épreuve de suppression** : supprimer un module doit faire réapparaître sa complexité chez N appelants, pas la faire disparaître.
- **Deux adapters rendent un seam réel** ; un seul adapter reste hypothétique et reste dans l'implémentation.

## Évolution sans big-bang

Chaque phase garde `pnpm check` vert ; l'ancienne forme reste disponible jusqu'à la phase suivante (expand–contract).

| Phase | Expansion | Migration | Contraction |
| --- | --- | --- | --- |
| 1 — Présentations | `components/sections/` dans chaque module propriétaire | sections alimentées par les loaders du domaine | aucune section de domaine dans les composants partagés |
| 2 — Tableau admin | descripteur `admin/columns.ts` par domaine + modèle complet dans `core/admin-table` + `DataView` partagé | les pages importent le descripteur, `AdminTable` adapte `model` à `DataView` et les listes spécifiques composent `DataView` | supprimer les helpers `window.render…` et les anciens composants de liste |
| 3 — Descripteurs admin | un `admin/` unique par domaine | faire consommer ce descripteur par le registre et le tableau | supprimer les descripteurs morts et les listes de chaînes cross-module |
| 4 — Wrappers | registry des `kind` dans `core/presentation` | appels directs aux kinds publics | supprimer les forwarders et les seams admin sans appelant |
| 5 — Gallery | un module admin Gallery paramétré par `sectionKey` | hôtel, restaurant et chambres passent par lui | supprimer `AdminGalleryPanel` et les payloads dupliqués |
| 6 — Registre | un module registre dans `core` | page d'accueil et layout admin le consultent | supprimer les deux cartes d'ordre parallèles |

## Garde-fous à ajouter à chaque phase

- `check:module-contracts` étendu : aucune présentation de domaine hors de son module, aucun SQL dans `components/**`, aucun `window.render…` de liste hors éditeur CMS autorisé.
- Un test de contrat par module : identité, capacités dérivées, descripteurs admin et présentations.
- `pnpm check`, `pnpm build` et `pnpm qa:smoke` verts à chaque phase.

## Décisions

- Cible : modules de domaine profonds, contrats partagés minimes, pages adaptatrices. Voir ADR 0006.
- ADR 0001 reste propriétaire de `PublicOrigin` ; 0002 du split Guest/Review ; 0003 des présentations dans leur module ; 0004 du slug dérivé ; 0005 des modules partagés approfondis.
- Le registre de la phase 6 ne réintroduit pas un DSL admin générique : il ne possède que l'ordre, pas le comportement.
