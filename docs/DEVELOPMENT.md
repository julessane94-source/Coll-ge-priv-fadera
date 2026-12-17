# Développement local

## Prérequis
- Node.js 22 LTS ou version compatible.
- npm.
- PostgreSQL 15 ou supérieur.

## Installation
1. Copier `.env.example` vers `.env` à la racine.
2. Générer un secret JWT : `openssl rand -base64 48`, puis le placer dans `AUTH_JWT_SECRET`.
3. Adapter `DATABASE_URL` avec les paramètres PostgreSQL locaux.
4. Installer les dépendances : `npm install`.
5. Générer Prisma : `npm run db:generate`.
6. Créer la base et appliquer la première migration : `npm run db:migrate`.
7. Renseigner temporairement les variables `INITIAL_ADMIN_*` dans l'environnement local.
8. Créer le premier compte Principal : `npm run admin:bootstrap -w @fode-fadera/api`.
9. Supprimer immédiatement les variables `INITIAL_ADMIN_*` de l'environnement.
10. Démarrer le web et l'API : `npm run dev`.

## Adresses locales
- Interface web : http://localhost:3000
- Connexion : http://localhost:3000/login
- Tableau de bord : http://localhost:3000/dashboard
- API : http://localhost:4000/api
- Santé API et connexion DB : http://localhost:4000/api/health

## Authentification
- `POST /api/auth/login` : connexion par e-mail et mot de passe.
- `GET /api/auth/me` : profil de la session courante.
- `POST /api/auth/logout` : fermeture de session.
- Jeton JWT de 15 minutes dans un cookie HttpOnly ; Secure et SameSite=None en production pour le web hébergé séparément de l'API.
- Les requêtes qui modifient des données doivent provenir d'une origine déclarée dans `WEB_ORIGIN`. Une requête avec le cookie de session mais sans origine est refusée.
- Les mots de passe sont hachés avec Argon2id.
- Les tentatives de connexion sont limitées ; un compte inactif est refusé.
- Les comptes et rôles sont relus en base sur les routes protégées.

Le script d'amorçage ne fonctionne que si aucun utilisateur n'existe. Il crée uniquement un compte PRINCIPAL et refuse de créer un compte supplémentaire. Il n'existe aucune route publique d'inscription ou d'attribution de rôle.

## Sécurité avant production
Configurer une limitation de débit au niveau du proxy/hébergeur, utiliser HTTPS, définir WEB_ORIGIN et NEXT_PUBLIC_API_URL avec les domaines réels, et vérifier le comportement du cookie entre les domaines choisis. Le contrôle d'origine bloque les requêtes intersites qui modifient des données via cookie ; toute nouvelle méthode ou tout nouveau client doit rester compatible avec ce contrôle. Activer MFA pour les comptes privilégiés avant la mise en production.

Ne jamais commiter `.env`, mots de passe, clés JWT, données réelles d'élèves ou exports contenant des données personnelles.

