# Rôles et autorisations

Rôles de départ : SUPER_ADMIN, PRINCIPAL, SURVEILLANT_GENERAL, FINANCIER, SECRETARIAT, RESPONSABLE_PEDAGOGIQUE, ENSEIGNANT, BIBLIOTHECAIRE, PARENT, ELEVE.

## Principes
- Refus par défaut ; aucune permission implicite.
- Contrôle d'accès côté API sur chaque ressource et chaque action.
- Enseignants limités aux classes et matières qui leur sont affectées.
- Parents limités aux enfants explicitement liés et autorisés.
- Élèves limités à leurs propres données.
- Informations disciplinaires et financières particulièrement restreintes.
- Exports, consultations sensibles et changements de rôle journalisés.

## Matrice indicative
| Domaine | Direction | Surveillance | Finances | Secrétariat | Pédagogie | Enseignant | Bibliothèque | Parent/élève |
|---|---|---|---|---|---|---|---|---|
| Paramètres | gérer | non | non | limité | non | non | non | non |
| Élèves | gérer | limité | identité minimale | gérer | lire | classes affectées | identité minimale | dossier lié uniquement |
| Présences | lire | gérer | non | lire | lire | saisir classes affectées | non | consulter enfant/soi |
| Notes | valider | non | non | non | superviser | saisir matières affectées | non | après publication |
| Bulletins | publier | non | non | préparer | contrôler | appréciations | non | versions publiées |
| Finances | superviser | non | gérer | limité | non | non | non | situation personnelle |

Matrice à valider par la direction avant implémentation.