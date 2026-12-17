# Architecture technique

## Applications
- apps/web : Next.js, TypeScript et Tailwind CSS.
- apps/api : NestJS, API REST, validation et contrôle d'accès.
- packages : contrats et types partagés si nécessaire.

## Données
PostgreSQL est la source de vérité. Prisma gère le schéma, les migrations et l'accès aux données. Utiliser des UUID. Stocker les montants en unités entières de FCFA, jamais en nombres flottants.

## Modules API présents
Authentification, rôles, années scolaires, élèves, responsables, inscriptions, classes, personnel, profils enseignants, affectations, présences, notes et finances.

Les emplois du temps, la discipline, les bulletins, la bibliothèque, les annonces et les notifications restent à concevoir et implémenter. Ne pas les présenter comme disponibles dans l'interface.

## Flux de sécurité
Le client appelle l'API HTTPS ; l'API authentifie l'utilisateur, vérifie rôle et portée (classe, matière, enfant, année), applique les règles métier, accède aux données via Prisma et journalise les opérations sensibles.

## Déploiement configuré
Web sur Vercel ; API et PostgreSQL sur Render. Render vérifie `/api/health` et applique les migrations Prisma au démarrage du service. Les déploiements automatiques restent désactivés pour permettre une mise en service contrôlée.

## Dimensionnement
Cible initiale : 600 à 1 000 élèves, à confirmer par tests de charge. Éviter les microservices prématurés.

