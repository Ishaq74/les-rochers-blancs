> Déplacé depuis `docs/research/legal-identity-sources.md` lors de la réorganisation documentaire. Le contenu de recherche est conservé ; vérifier la date et les sources avant toute réutilisation opérationnelle.

# Sources de l'identité légale du seed

Date : 2026-12-17. Périmètre : vérifier, à partir de sources publiques, les valeurs écrites dans `src/database/data/02-site-settings.data.ts`. Ce document ne certifie aucune conformité légale et ne remplace pas la confirmation du propriétaire.

## Sources consultées

| Clé | Source | Nature |
| --- | --- | --- |
| O1 | https://annuaire-entreprises.data.gouv.fr/entreprise/hotel-les-rochers-blancs-hotel-les-rochers-blancs-331676205 | Annuaire des Entreprises, service public fondé sur le répertoire Sirene de l'Insee |
| O2 | https://annuaire-entreprises.data.gouv.fr/etablissement/33167620500015 | Fiche établissement du même service public |
| O3 | https://annuaire-entreprises.data.gouv.fr/entreprise/331676205 | Reconsultation ciblée le 2027-01-01 de la fiche de l'unité légale et de son établissement actif |
| S1 | https://www.societe.com/societe/hotel-les-rochers-blancs-331676205.html | Registre sociétés privé, sources Insee/RNE |
| S2 | https://pappers.fr/entreprise/hotel-les-rochers-blancs-331676205 | Registre sociétés privé |
| S3 | https://www.lesrochersblancs.com/mentions-legales/ | Site officiel de l'établissement |
| S4 | https://lespme.com/entreprises/hotel-les-rochers-blancs-331676205 | Registre sociétés privé |
| S5 | https://www.infogreffe.fr/entreprise/331676205 | Réseau officiel des greffes du tribunal de commerce (Infogreffe/CNGT) |

## Revalidation ciblée du 1er janvier 2027

La fiche publique [Annuaire des Entreprises — SIREN 331 676 205](https://annuaire-entreprises.data.gouv.fr/entreprise/331676205) a été reconsultée. Elle affichait toujours l'unité légale en activité, le SIREN `331 676 205`, le SIRET du siège `331 676 205 00015`, la TVA intracommunautaire `FR08 331 676 205`, la forme SARL et l'adresse « LE SEMNOZ 74540 VIUZ-LA-CHIESAZ ». La fiche affichait une dernière mise à jour des données Sirene au 5 octobre 2026 et du RNE au 18 août 2026 : il s'agit d'une reconsultation au 1er janvier, pas d'une attestation émise à cette date.

La page mentionne également l'entrée en vigueur au 1er janvier 2027 de la nomenclature NAF 2025 et affiche le code d'activité NAF 2025 `68.20H` à côté de l'ancien `68.20B`. Cette observation n'entraîne aucun changement du seed dans ce chantier documentaire ; elle doit être examinée par le propriétaire si un code d'activité est affiché publiquement ou utilisé dans un document contractuel.

La reconsultation ne confirme toujours pas le directeur de publication, l'hébergeur, le médiateur ni l'usage des coordonnées de contact du site officiel. Ces éléments restent à confirmer par le propriétaire ; une fiche d'entreprise publique ne vaut pas validation de ces mentions éditoriales ou contractuelles.

## Valeurs confirmées par une source publique

| Réglage | Valeur du seed | Confirmation |
| --- | --- | --- |
| `legal_siret` | `331 676 205 00015` | O1 et O2 affichent « SIRET. 331 676 205 00015 » ; S1 confirme le SIRET du siège social. |
| `legal_vat` | `FR08 331676205` | O1 affiche « N° TVA Intracommunautaire. FR08 331 676 205 » ; S2 et le Figaro donnent `FR08331676205`. La différence est uniquement l'espacement. |
| `legal_company_form` | `Société à responsabilité limitée (SARL)` | S1 et S2 donnent « Société à responsabilité limitée (SARL) ». S4 donne « société à responsabilité limitée (sans autre indication) ». |
| Adresse du siège | `LE SEMNOZ, 74540 VIUZ-LA-CHIESAZ` | O1 et O2 affichent « LE SEMNOZ 74540 VIUZ-LA-CHIESAZ ». |
| `contact_phone` | `+33 4 50 01 23 60` | S3 affiche « +33 (0) 4 50 01 23 60 ». |
| Email de contact du site officiel | `lesrochersblancs@outlook.com` | S3. Le seed utilise `contact@lesrochersblancs.fr`, qui est l'adresse du projet, pas celle du site officiel. |

## Points non tranchés

- **`legal_rcs`** : le seed contient `331 676 205 R.C.S. Annecy`. S5 (Infogreffe, réseau officiel des greffes) indique « Greffe Annecy » pour le SIREN 331 676 205. La mention « R.C.S. Viuz-La-Chiesaz » de S4 est donc écartée : elle utilise la commune du siège, pas le greffe compétent. La valeur du seed est cohérente avec la source officielle ; la confirmation du propriétaire reste utile pour la formulation exacte.
- **`legal_publishing_director`** : le seed contient `Clarisse Perrier`, gérante selon S1. Le titre de « directeur de la publication » est une affirmation éditoriale, pas une donnée du registre. Le propriétaire doit confirmer.
- **`legal_host_*`** : les valeurs viennent de S3 (1&1 / IONOS, 7 Place de la Gare – 57200 Sarreguemines, +33 9 70 80 89 11). L'hébergeur peut avoir changé depuis la rédaction de cette page.
- **`legal_mediator`** : AME CONSO et son adresse viennent de S3. À confirmer.
- **`legal_photo_credits`** : `Les Rochers Blancs` est une valeur de projet, pas une donnée de registre.

## Décision

À la rédaction de cette recherche, aucune valeur n'avait été modifiée. Le 19 décembre 2026, `contact_address` et les textes publics ont été alignés sur l'adresse O1/O2 (`Le Semnoz, 74540 Viuz-la-Chiesaz`) afin de supprimer la contradiction Annecy 74000 / Viuz-la-Chiesaz 74540. Les autres valeurs et réserves restent inchangées ; le propriétaire doit toujours les confirmer et aucune conformité légale n'est certifiée.
