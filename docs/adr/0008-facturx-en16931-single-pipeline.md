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
- **Statut de validation (14 décembre 2026) : non validé.** Le rapport (`EmissionValidationReport`) porte `valid: false` et `conformanceClaimed: false`. Aucune dimension non vérifiée n'est rapportée `valid: true`. Les dimensions réellement vérifiées sont : cohérence du snapshot, contrat CII/business terms implémenté en code, programme de police TrueType réel (Lato, SIL OFL, sous-ensemble embarqué), profil ICC sRGB2014 réel de l'ICC embarqué comme output intent, intégrité de la pièce jointe XML et concordance des totaux lisibles.
- Blocages précis des dimensions non validées (`VALIDATION_BLOCKERS` dans `src/modules/invoicing/emission/contract.ts`) :
  - **XSD CII officiel** : le téléchargement du paquet Factur-X 1.10 du FNFE-MPE (`https://fnfe-mpe.org/factur-x/`) exige une inscription par email ; aucun XSD officiel n'a pu être obtenu depuis la source primaire, et aucun validateur XSD n'est embarqué.
  - **Schematron EN 16931 officiel** : provient du même paquet fermé ; aucun moteur Schematron/XSLT n'est installé dans le projet.
  - **PDF/A-3 (VeraPDF)** : aucun validateur PDF/A n'est exécuté ; VeraPDF nécessite un runtime Java absent de cet environnement (`java: command not found`). Les marqueurs PDF/A-3 sont vérifiés mais ne constituent pas une validation tiers.
- Conséquence opérationnelle : le document est produit localement avec un rapport honnête ; il ne doit pas être présenté comme conforme PDF/A-3 ou Factur-X certifié tant que ces trois dimensions n'ont pas été validées avec les artefacts officiels.
- Les événements du cycle de vie sont journalisés dès maintenant (émission, avoir, annulation, envoi réussi ou `send_failed`) pour anticiper une éventuelle refonte ISCA si un encaissement en ligne arrive.
