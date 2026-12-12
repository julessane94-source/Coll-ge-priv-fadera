# Développement local

## Prérequis
- Node.js 22 LTS ou version compatible.
- npm.
- PostgreSQL 15 ou supérieur.

## Installation
1. Copier `.env.example` vers `.env` à la racine.
2. Adapter `DATABASE_URL` avec les paramètres PostgreSQL locaux.
3. Installer les dépendances : `npm install`.
4. Générer Prisma : `npm run db:generate`.
5. Créer la base et appliquer la première migration : `npm run db:migrate`.
6. Démarrer le web et l'API : `npm run dev`.

## Adresses locales
- Interface web : http://localhost:3000
- API : http://localhost:4000/api
- Santé API et connexion DB : http://localhost:4000/api/health

## Important
Aucun compte administrateur n'est créé automatiquement. Ne pas ouvrir une inscription publique avec un rôle privilégié. La création du premier compte de direction doit passer par une procédure d'amorçage protégée, définie avant la mise en service.

Ne jamais commiter `.env`, mots de passe, clés JWT, données réelles d'élèves ou exports contenant des données personnelles.
