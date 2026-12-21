# Présentations multi-format pour Post

Le blog n'offrait qu'une seule forme d'affichage (une grille de cartes), alors que les contenus sont les mêmes partout. Nous déclarons désormais des **variantes de présentation** par rôle du contrat de module (`card`, `list`, `single`, `ui`) et plusieurs **modes de vue** publics (grille, liste, lecture). La source de vérité est la déclaration de chaque module, pas une liste générique partagée :

- Blog (`src/modules/blog/module.ts`) : `card` — `default`, `compact`, `dense`, `horizontal` ; `list` — `default`, `search`, `category`, `pagination` ; `single` — `default`, `reader` ; `ui` — `comment-form`, `comment-thread`, `category-admin`, `view-toggle`, `reader-toggle`, `search-form`.

Aucune variante `mise en avant`/`featured` n'est déclarée. `compact` et `dense` ne sont que des rendus de carte du blog, pas des listes ; la recherche du blog est la liste filtrée par `q` — il n'existe pas de liste `dense` ou `recherche` distincte. Seuls les kinds publics restent déclarés dans les contrats de module.

Le motif des bascules publiques reprend l'accessibilité déjà présente dans le projet : boutons accessibles, état mémorisé. Côté public la préférence vit dans un cookie (`blog-view`, `blog-reader`) pour être respectée au rendu serveur. Le mode lecture s'applique au contenu long du blog.

Les listes d'administration utilisent le composant `DataView` repris d'`Ishaq74/atlaselle`. Il possède les trois modes `list`, `table` et `cards`, le rendu responsive, le sélecteur Starwind et la préférence `localStorage` (`atlaselle:admin:data-view`). `AdminTable` reste l'adaptateur du modèle `core/admin-table` vers ce composant ; les autres listes admin le composent directement. Les lignes sont rendues côté serveur au chargement. La recherche temps réel déjà admise pour le blog et les commentaires conserve son endpoint JSON et actualise les trois représentations.

Le `DataView` est importé sans le registre générique de capacités d'Atlaselle : le contrat de module reste petit et les composants de domaine restent dans leur module.

**Considered Options** : garder un unique tableau SSR par ressource (rejeté : pas de représentation mobile commune et aucune préférence partagée) ; importer le registre avec `DataView` (rejeté : machine disproportionnée) ; reprendre uniquement `DataView` et laisser les descripteurs de domaine alimenter un adaptateur central (retenu).
