# FODÉ FADERA SCHOOL MANAGER

Plateforme web et mobile de gestion scolaire du Collège privé Fodé FADERA de Sédhiou (Sénégal).

## Fonctions déjà présentes
- Connexion sécurisée, sessions par cookie et autorisations côté API selon le rôle.
- Gestion des élèves, responsables légaux, classes, années et inscriptions.
- Gestion du personnel et affectations des enseignants aux classes.
- Frais scolaires, paiements et suivi pédagogique (notes et présences).
- Espaces de travail par rôle, avec portails parent et élève liés aux comptes autorisés.

Les comptes sont créés par l'administration ; il n'y a pas d'inscription publique ni de rôle choisi par l'utilisateur.

## À construire ou valider avec l'établissement
Emplois du temps, discipline, conseils et bulletins, bibliothèque, communication et notifications ne sont pas encore couverts par les parcours actuels. Les règles de coefficients, de passage, de frais et de clôture doivent être confirmées par la direction. Les paiements sont enregistrés manuellement ; aucun prestataire de paiement n'est intégré.

## Architecture et hébergement
- Web : Next.js et TypeScript.
- API REST : NestJS et TypeScript.
- Base : PostgreSQL et Prisma.
- Hébergement configuré : Vercel pour le web et Render pour l'API et PostgreSQL.

Architecture en monolithe modulaire, adaptée à un établissement d'environ 600 à 1 000 élèves.

## Principes essentiels
1. Identité élève permanente, inscriptions séparées par année scolaire.
2. Notes, présences et finances rattachées à l'inscription annuelle.
3. Accès parent limité aux enfants liés au compte.
4. Autorisations contrôlées côté API, refus par défaut.
5. Bulletins publiés versionnés et corrections auditées.
6. Paiements idempotents et opérations sensibles journalisées.
7. Années clôturées en lecture seule sauf procédure auditée.

## Mise en service
Le dépôt et les services d'hébergement sont configurés, mais cela ne suffit pas à autoriser la collecte de dossiers scolaires réels. Avant l'ouverture aux familles : confirmer le domaine public, les accès Vercel, les sauvegardes et la restauration, le plan PostgreSQL pérenne, la procédure d'amorçage du compte principal et les règles de protection des données avec la direction.

Les données concernent des mineurs. Faire valider les formalités applicables auprès de la CDP du Sénégal et les obligations liées à la loi n° 2008-12 avant toute collecte réelle. Ne pas utiliser de vrais dossiers d'élèves dans les essais.

Voir [le guide d'exploitation](docs/OPERATIONS.md) pour la configuration Render/Vercel, les migrations et le premier compte administrateur.

