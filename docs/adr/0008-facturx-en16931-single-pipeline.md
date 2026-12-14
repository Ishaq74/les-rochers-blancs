# Factur-X EN 16931, pipeline d'émission unique

Toute facture est produite par un seul pipeline : un PDF/A-3 lisible et des données structurées conformes au profil **EN 16931** de Factur-X 1.10 / ZUGFeRD 2.6, générés depuis le même snapshot immuable que l'impression, l'aperçu et l'envoi par email. Aucune transmission à une plateforme agréée n'est effectuée pour l'instant, et aucune certification NF525 ou NF203 n'est revendiquée.

Le profil EN 16931 est retenu parce que MINIMUM et BASIC WL ne sont tolérés en France que jusqu'en septembre 2027 ; un pipeline unique évite de maintenir deux formats selon le type de client.

**Considered Options**
- MINIMUM / BASIC WL : rejeté — profils transitoires, non pérennes.
- EXTENDED : écarté pour l'instant — plus riche (prix TTC, montants nets) mais plus lourd à valider.
- Deux pipes B2B Factur-X / B2C PDF simple : rejeté — duplication du modèle et des tests.
- PDF simple sans XML structuré : rejeté — incompatible avec une émission Factur-X ultérieure sans réécriture.

**Consequences**
- Le snapshot doit exposer les *business terms* EN 16931 : parties, dates, lignes, quantités, prix HT/TVA, totaux, conditions de paiement.
- Validation XSD CII, Schematron EN 16931 et VeraPDF à prévoir avant la première émission réelle. En l'absence des bundles officiels et de VeraPDF en ligne dans ce dépôt, l'émission implémente une validation structurelle déterministe des *business terms* EN 16931 et des marqueurs PDF/A-3 (`VALIDATION_LIMITATIONS` dans `src/modules/invoicing/emission/contract.ts`) : ce n'est pas une certification tiers.
- Les événements du cycle de vie sont journalisés dès maintenant pour anticiper une éventuelle refonte ISCA si un encaissement en ligne arrive.
