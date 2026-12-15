# Facture immuable, avoir et numérotation continue

Les **Invoice** émises sont figées : numéro séquentiel continu par année, identité du **Customer**, lignes et TVA ne sont jamais modifiés. Une erreur se corrige par une **CreditNote** qui référence la facture d'origine — jamais par écrasement — et l'annulation consomme son propre numéro.

Ce choix satisfait l'exigence de numérotation unique et continue du CGI et rend l'historique vérifiable ; il interdit de « réparer » une facture en place. Un **Quote** reste modifiable jusqu'à sa conversion, puis devient readonly.

**Considered Options**
- Facture éditable après émission : rejeté — casserait la continuité de la numérotation et l'imputabilité de la TVA.
- Annuler puis réémettre sans avoir : écarté au profit de l'avoir, plus proche de l'usage comptable et explicitement choisi.

**Consequences**
- Aucun `UPDATE`/`DELETE` sur une facture émise ; l'historique est conservé 10 ans en archivage intermédiaire séparé (politique détaillée dans l'ADR 0010).
- L'annulation n'est pas un statut : elle est dérivée de l'existence d'une note d'annulation (`kind = cancellation`) via `isInvoiceCancelled` (ADR 0010). Aucun `UPDATE` n'écrit `cancelled` sur la facture d'origine ; seules les notes d'avoir et d'annulation font partie du modèle.
