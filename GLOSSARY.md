# Les Rochers Blancs

Le domaine du site de l'hôtel-restaurant : ce qui est publié aux visiteurs, ce qu'ils nous renvoient, et les règles qui decident de sa visibilité publique.

## Language

**Post**:
Un article du blog, publié dans une ou plusieurs langues.
_Avoid_: article, entrée de blog

**Review**:
Une note de 1 à 5, avec un texte optionnel, laissée par un **Account** sur un **Post**.
_Avoid_: avis, témoignage, feedback, Note

**Guest**:
Une personne qui visite le site sans être connectée.
_Avoid_: visiteur, utilisateur

**Customer**:
Une personne ou une organisation qui réserve ou achète à l'hôtel-restaurant. C'est la fiche qui porte ses factures, ses devis et ses réservations, distincte d'un **Account**.
_Avoid_: client, Guest, dossier

**Account**:
L'identité authentifiée d'une personne sur le site, distincte de son **Customer**.
_Avoid_: utilisateur, user, membre

**Comment**:
Un message laissé par un **Account** sur un **Post**, soumis à un **ModerationState**.
_Avoid_: message, remarque, feedback

**Reaction**:
Le choix d'un **Account** sur un **Post**, parmi les types `LIKE`, `LOVE`, `FIRE` et `CLAP` définis par `REACTION_TYPES` et stocké dans `postReactions`. Un Account n'a qu'une Reaction par Post : `toggleBlogReaction` ajoute la réaction, la retire si le même type est choisi à nouveau, ou remplace l'ancien type sinon.
_Avoid_: like, émoji, vote

**Invoice**:
Un document adressé à un **Customer** qui constate une vente, son montant et sa TVA. Son contenu et sa numérotation sont figés dès l'émission.
_Avoid_: facture

**Quote**:
Une proposition commerciale adressée à un **Customer**, convertible en **Invoice**.
_Avoid_: devis

**CreditNote**:
Un document qui corrige une **Invoice** déjà émise en référençant son numéro et sa date, sans modifier l'original.
_Avoid_: avoir, note de crédit

**InvoiceEvent**:
Un événement horodaté du cycle de vie d'une **Invoice** — émission, avoir, annulation ou envoi — enregistré une fois dans son journal et consultable en lecture seule depuis l'administration.
_Avoid_: journal event, événement, log, audit trail

**PostReview**:
Une **Review** attachée à un **Post**.
_Avoid_: avis de blog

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
La forme choisie pour afficher une liste publique de **Post** : grille, liste ou lecture. Le visiteur choisit ; les listes d'administration utilisent le **Tableau d'administration**.
_Avoid_: format, vue, affichage, sections

**Variante de présentation**:
Une déclinaison d'une carte ou d'une page de **Post** — compacte, mise en avant, horizontale ou mode lecture — partagée par les pages publiques et l'administration.
_Avoid_: thème, template, layout, design

**Mode lecture**:
Une présentation resserrée d'un **Post**, centrée sur le texte et sa progression de lecture.
_Avoid_: lecteur, reader, article plein écran

**Tableau d'administration**:
La présentation partagée d'une liste dans l'administration : colonnes fournies par le domaine, état vide et pagination possédés par le module commun, filtres portés par l'URL, et choix entre liste compacte, tableau et cartes.
_Avoid_: table admin, datatable, grille d'administration
