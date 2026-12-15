# Arborescence cible — pattern final et évolution

## État actuel

`src/` contient (hors `node_modules`) : `core` 33 fichiers, `modules` 209 (14 modules), `components` 261 (dont les primitives Starwind), `pages` 38, `actions` 1, `database/data` 32, plus `auth`, `db`, `i18n`, `layouts`, `smtp`, `styles`, `assets`. Il n'existe **plus** de dossier `src/lib` : ses anciens fichiers (`settings.ts`, `uploads.ts`, `i18n.ts`) ont été déplacés dans `src/core/` et sont référencés sous ce chemin partout dans le dépôt.

Les quatorze modules de domaine sont `account`, `blog`, `booking`, `contact`, `content`, `dashboard`, `gallery`, `guest-records`, `hotel`, `invoicing`, `media`, `restaurant`, `reviews`, `settings`. Les contrats partagés vivent dans `src/core`. Le registre d'actions est un adapter unique dans `src/actions/index.ts`. L'ADR 0006 décrit le pattern cible et précède l'ajout des modules `account`, `invoicing` et `settings`.

Le désordre ressenti vient de six doublures de propriété, pas du nombre de modules :

1. des présentations de domaine dans `src/components/sections` (`AboutSection` résiduel) alors que le module propriétaire n'a pas de dossier de présentation ;
2. un `Tableau d'administration` dont le cœur était un helper d'URL et dont les 19 pages portaient le modèle — corrigé par le descripteur de domaine ;
3. un concept « admin » décrit quatre fois (`admin/resource.ts`, `components/admin`, `admin/index`, registre d'actions) ;
4. des wrappers de présentation qui ne transmettent qu'un `kind`, et des seams admin sans appelant ;
5. deux présentations admin pour un seul **Gallery**, dont une dans le dossier neutre ;
6. deux sources d'ordre (page d'accueil et layout admin) alors que `core/modules.ts` définit un contrat sans consommateur.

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
│   ├── layout/ seo/            # adaptateurs de mise en page et de métadonnées
│   └── sections/               # disparaît : chaque section rentre dans son module
├── pages/
│   ├── [lang]/                 # adaptateurs publics : loader de domaine + composant de module
│   └── admin/                  # adaptateurs admin : loader admin + descripteur + AdminTable
├── actions/index.ts            # registre d'actions uniquement, zéro implémentation
├── db/schema.ts                # unique source de schéma
├── database/data/              # données de seed numérotées, ordre dans manifest.ts
└── auth/ db/ i18n/ layouts/ styles/ assets/   # infrastructure et données, aucun domaine
```

Règles du pattern :

- **Aucun SQL hors des loaders du domaine propriétaire.** Une présentation ne fait pas de `db.select`.
- **Aucun markup de domaine dans une page.** La page orchestre, elle ne construit ni lignes ni cellules.
- **Un seul descripteur admin par domaine**, dans `admin/` ; il alimente le module `core/admin-table`.
- **Une seule présentation admin par concept.** Le Gallery possède la sienne ; hôtel et restaurant ne la dupliquent pas.
- **Pas de wrapper purement transmetteur.** Si un composant ne fait que passer un `kind`, le passage se fait à l'appelant.
- **Un seul propriétaire de l'ordre** des sections publiques et des ressources admin : le registre de `core`.
- **Le test passe par le même seam que l'appelant.** Un test de module n'atteint pas l'implémentation privée.
- **Épreuve de suppression** : supprimer un module doit faire réapparaître sa complexité chez N appelants, pas la faire disparaître.
- **Deux adapters rendent un seam réel** ; un seul adapter reste hypothétique et reste dans l'implémentation.

## Évolution sans big-bang

Chaque phase garde `pnpm check` vert ; l'ancienne forme reste disponible jusqu'à la phase suivante (expand–contract).

| Phase | Expansion | Migration | Contraction |
| --- | --- | --- | --- |
| 1 — Présentations | créer `components/sections/` dans chaque module | déplacer huit sections, les alimenter par les loaders du domaine | supprimer `src/components/sections` (reste `AboutSection` → `content`) |
| 2 — Tableau admin | descripteur `admin/columns.ts` par domaine + modèle complet dans `core/admin-table` | 19 pages importent le descripteur, `AdminTable` ne reçoit que `model` | supprimer les helpers `window.render…` et les anciens composants de liste |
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
