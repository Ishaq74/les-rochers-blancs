# Présentations multi-format pour Post et Service

Le blog et les prestations n'offraient qu'une seule forme d'affichage (une grille de cartes), alors que les contenus sont les mêmes partout. Nous déclarons désormais plusieurs **variantes de présentation** pour le **Post** et le **Service** (compacte, mise en avant, horizontale, dense, recherche, mode lecture) et plusieurs **modes de vue** publics (grille, liste, lecture). Le mode tableau reste réservé au Tableau d'administration ; les bascules admin ont été retirées quand les listes d'administration sont passées en rendu serveur.

Le motif de bascule est repris de `src/pages/admin/cms/index.astro`, déjà dans le projet : boutons accessibles, état mémorisé. Côté public la préférence vit dans un cookie (`blog-view`, `services-view`, `blog-reader`, `services-reader`) pour être respectée au rendu serveur ; côté administration elle vit dans `localStorage` (`blog-admin-view`, `services-admin-view`) comme pour le CMS. Le mode lecture s'applique aux deux contenus longs, pas seulement au blog.

`Ishaq74/atlaselle` a servi d'aide : ses variantes et sa bascule ont été lues, pas copiées aveuglément. Nous avons refusé d'importer son `DataView` générique et son registre de 15 capacités — le contrat de module reste petit et les composants restent dans leur module.

**Considered Options** : garder un unique rendu par module (rejeté : appauvrit la lecture et oblige à réécrire plus tard) ; importer le registre et le `DataView` d'atlaselle tels quels (rejeté : machine disproportionnée pour un site d'hôtel-restaurant).
