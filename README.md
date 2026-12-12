# FODÉ FADERA SCHOOL MANAGER

Plateforme web et mobile de gestion scolaire du Collège privé Fodé FADERA de Sédhiou (Sénégal).

## Modules prévus
Élèves et responsables, inscriptions annuelles, classes et séries, personnel, emplois du temps, présences, discipline, évaluations, notes, conseils de classe, bulletins, finances, paiements, bibliothèque, communication, notifications et portails par rôle.

## Architecture cible
- Web : Next.js, TypeScript, Tailwind CSS
- API : NestJS, TypeScript, REST
- Base : PostgreSQL et Prisma
- Tests : Jest et Vitest
- Hébergement envisagé : Vercel pour le web, Render pour l'API et PostgreSQL

Architecture en monolithe modulaire, adaptée à un établissement d'environ 600 à 1 000 élèves.

## Principes essentiels
1. Identité élève permanente, inscriptions séparées par année scolaire.
2. Notes, présences et finances rattachées à l'inscription annuelle.
3. Accès parent limité aux enfants liés au compte.
4. Autorisations contrôlées côté API, refus par défaut.
5. Bulletins publiés versionnés et corrections auditées.
6. Paiements idempotents et opérations sensibles journalisées.
7. Années clôturées en lecture seule sauf procédure auditée.

## Confidentialité
Les données concernent des mineurs. Faire valider les formalités applicables auprès de la CDP du Sénégal et les obligations liées à la loi n° 2008-12 avant toute collecte réelle.

Statut : conception et fondation. Aucun service de production ni paiement réel n'est configuré.