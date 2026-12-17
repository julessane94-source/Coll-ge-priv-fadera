# Sécurité et protection des données

## Mesures minimales
- HTTPS obligatoire ; cookies Secure, HttpOnly et SameSite.
- Mots de passe hachés avec Argon2id ; aucun secret dans Git.
- MFA pour les comptes privilégiés.
- Limitation des tentatives de connexion et réinitialisation sécurisée.
- Autorisation côté API, contrôle de portée et refus par défaut.
- Validation serveur et contrôle de l'en-tête Origin pour les requêtes qui modifient des données via cookie ; les requêtes sans origine porteuses d'un cookie de session sont refusées.
- Fichiers privés avec liens temporaires et contrôle de type/taille.
- Journal d'audit, sauvegardes chiffrées et restauration testée.
- Secrets séparés par environnement et rotation régulière.

## Données de mineurs
Limiter la collecte au nécessaire. Définir finalités, accès, durées de conservation, droits des personnes et procédures de communication aux responsables légaux.

## Sénégal
Faire examiner le traitement au regard de la loi n° 2008-12 et des formalités applicables auprès de la Commission de Protection des Données Personnelles (CDP), avant collecte réelle ou transfert de données.

## Paiements
Ne pas stocker de données de carte ni de secrets Orange Money/Wave. Utiliser des prestataires autorisés, vérifier les notifications côté serveur, appliquer idempotence et rapprochement. En attendant, seuls les encaissements manuels justifiés sont prévus.

Mise en production interdite tant que les rôles, sauvegardes, accès parent/élève et formalités de protection des données ne sont pas validés.

