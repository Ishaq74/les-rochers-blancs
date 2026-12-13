# Présentations multi-format pour Post et Service

Le blog et les prestations n'offraient qu'une seule forme d'affichage (une grille de cartes), alors que les contenus sont les mêmes partout. Nous déclarons désormais des **variantes de présentation** par rôle du contrat de module (`card`, `list`, `single`, `ui`) et plusieurs **modes de vue** publics (grille, liste, lecture). La source de vérité est la déclaration de chaque module, pas une liste générique partagée :

- Blog (`src/modules/blog/module.ts`) : `card` — `default`, `compact`, `dense`, `horizontal` ; `list` — `default`, `search`, `category`, `pagination` ; `single` — `default`, `reader` ; `ui` — `comment-form`, `comment-thread`, `category-admin`, `view-toggle`, `reader-toggle`, `search-form`.
- Prestations (`src/modules/services/module.ts`) : `card` — `default`, `horizontal` ; `list` — `default` ; `single` — `default`, `content`, `cocoon`, `reader` ; `ui` — `view-toggle`, `reader-toggle`, `search-form`.

Aucune variante `mise en avant`/`featured` n'est déclarée. `compact` et `dense` ne sont que des rendus de carte du blog, pas des listes ; la recherche du blog est la liste filtrée par `q` et, pour les prestations, le formulaire de recherche est un composant `ui` — il n'existe pas de liste `dense` ou `recherche` distincte pour ce module. Les listes d'administration sont des tableaux rendus côté serveur : leurs bascules de vue, leurs kinds de présentation et leurs helpers ont été retirés. Seuls les kinds publics restent déclarés.

Le motif des bascules publiques reprend l'accessibilité déjà présente dans le projet (`src/pages/admin/cms/index.astro` à l'époque) : boutons accessibles, état mémorisé. Côté public la préférence vit dans un cookie (`blog-view`, `services-view`, `blog-reader`, `services-reader`) pour être respectée au rendu serveur ; côté administration, plus aucune clé `localStorage` de présentation ne subsiste. Le mode lecture s'applique aux deux contenus longs, pas seulement au blog.

`Ishaq74/atlaselle` a servi d'aide : ses variantes et sa bascule ont été lues, pas copiées aveuglément. Nous avons refusé d'importer son `DataView` générique et son registre de 15 capacités — le contrat de module reste petit et les composants restent dans leur module.

**Considered Options** : garder un unique rendu par module (rejeté : appauvrit la lecture et oblige à réécrire plus tard) ; importer le registre et le `DataView` d'atlaselle tels quels (rejeté : machine disproportionnée pour un site d'hôtel-restaurant).
