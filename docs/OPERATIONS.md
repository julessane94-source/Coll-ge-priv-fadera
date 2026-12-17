# Guide d'exploitation

## Configuration

- Render héberge l'API et PostgreSQL. Vercel héberge l'interface Next.js.
- Render doit fournir `DATABASE_URL`, `AUTH_JWT_SECRET` (au moins 32 caractères) et `WEB_ORIGIN` (origine HTTPS exacte de l'interface).
- Vercel doit fournir `NEXT_PUBLIC_API_URL`, par exemple `https://<service-api>.onrender.com/api`.
- Une prévisualisation Vercel ne doit pas utiliser l'API ni la base de production. Créer une API et une base de préproduction avant d'ajouter cette variable à la cible Preview.
- Le déploiement Render reste manuel (`autoDeploy: false`) afin de permettre la revue d'un changement avant publication.

## Migrations et démarrage

Le build génère Prisma et compile l'API sans modifier la base. Au démarrage, Render exécute `prisma migrate deploy` puis lance l'API. Une erreur de migration empêche volontairement le service de démarrer ; consulter les journaux Render et corriger la migration avant de relancer le déploiement.

Le contrôle de santé `/api/health` renvoie HTTP 200 quand PostgreSQL répond et HTTP 503 si la base est indisponible. Utiliser cet endpoint comme contrôle de santé Render.

## Premier compte Direction

1. Configurer temporairement `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, `INITIAL_ADMIN_FIRST_NAME` et `INITIAL_ADMIN_LAST_NAME` dans l'environnement du service.
2. Utiliser une seule fois `npm run admin:bootstrap -w @fode-fadera/api` avec ces mêmes identifiants.
3. Se connecter, changer le mot de passe temporaire si nécessaire, puis retirer immédiatement les quatre variables du service.

L'amorçage refuse de créer un compte si un utilisateur existe déjà. Ne jamais publier ces identifiants ni les ajouter au dépôt.

## Avant d'utiliser de vrais dossiers

- Définir le domaine officiel, vérifier les accès Vercel et relier ce domaine au projet retenu.
- Choisir un plan PostgreSQL pérenne, configurer les sauvegardes et tester une restauration.
- Faire valider par la direction les rôles, les règles scolaires, la conservation des dossiers et les formalités applicables aux données de mineurs au Sénégal.
- Tester les parcours avec des données fictives, notamment les accès parent/enfant et les périmètres enseignants.
- Ne pas utiliser la préproduction avec des identifiants ou des données réelles.

