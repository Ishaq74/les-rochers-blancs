# Les Rochers Blancs

Le domaine du site de l'hôtel-restaurant : ce qui est publié aux visiteurs, ce qu'ils nous renvoient, et les règles qui decident de sa visibilité publique.

## Language

**Post**:
Un article du blog, publié dans une ou plusieurs langues.
_Avoid_: article, entrée de blog

**Service**:
Une prestation de l'hôtel-restaurant, décrite dans une ou plusieurs langues.
_Avoid_: prestation, offre, module service

**Review**:
Une note de 1 à 5, avec un texte optionnel, laissée par un **Guest** sur un **Post** ou un **Service**.
_Avoid_: avis, témoignage, feedback, Note

**Guest**:
Une personne qui consulte le site et peut laisser un **Comment** ou une **Review**.
_Avoid_: visiteur, utilisateur, client

**Comment**:
Un message laissé par un **Guest** sur un **Post**, soumis à un **ModerationState**.
_Avoid_: message, remarque, feedback

**PostReview**:
Une **Review** attachée à un **Post**.
_Avoid_: avis de blog

**ServiceReview**:
Une **Review** attachée à un **Service**.
_Avoid_: avis de prestation

**HelpfulVote**:
Le vote d'un compte authentifié qui marque une **Review** comme utile, compté une seule fois par **Review**.
_Avoid_: like, pouce, utile

**ModerationState**:
L'état unique d'un **Comment** ou d'une **Review** : en attente, approuvé ou rejeté. Seul l'état approuvé est visible publiquement.
_Avoid_: isApproved, isRejected, statut, modération

**Gallery**:
Un ensemble ordonné de médias rattaché à une entité de l'hôtel-restaurant (hôtel, restaurant ou chambre).
_Avoid_: carrousel, album, médias

**OpeningHours**:
Les plages horaires d'ouverture de l'hôtel-restaurant, publiées dans le site.
_Avoid_: horaires, schedule

**PublicOrigin**:
L'origine publique canonique du site, dont dérivent les origines de confiance, la CSP et le sitemap.
_Avoid_: SITE_URL, APP_DOMAIN, site, configuration du site

**Mode de vue**:
La forme choisie pour afficher une liste publique de **Post** ou de **Service** : grille, liste ou lecture. Le visiteur choisit ; les listes d'administration utilisent le **Tableau d'administration**.
_Avoid_: format, vue, affichage, sections

**Variante de présentation**:
Une déclinaison d'une carte ou d'une page de **Post** ou de **Service** — compacte, mise en avant, horizontale ou mode lecture — partagée par les pages publiques et l'administration.
_Avoid_: thème, template, layout, design

**Mode lecture**:
Une présentation resserrée d'un **Post** ou d'un **Service**, centrée sur le texte et sa progression de lecture.
_Avoid_: lecteur, reader, article plein écran

**Tableau d'administration**:
La présentation partagée d'une liste dans l'administration : colonnes fournies par le domaine, état vide et pagination possédés par le module commun, filtres portés par l'URL.
_Avoid_: table admin, datatable, grille d'administration
