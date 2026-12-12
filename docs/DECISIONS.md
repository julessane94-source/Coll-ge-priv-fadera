# Registre des décisions

| Sujet | Décision initiale | Justification |
|---|---|---|
| Architecture | Monolithe modulaire | Exploitation simple pour 600 à 1 000 élèves |
| Web | Next.js + TypeScript | Interface responsive et PWA possible |
| API | NestJS + REST | Modules et autorisations centralisés |
| Base | PostgreSQL + Prisma | Relations et transactions fiables |
| Hébergement | Vercel + Render envisagés | Séparation web/API/base |
| Élève | Identité permanente | Historique entre années |
| Inscription | Annuelle | Données scolaires isolées par année |
| Bulletin | Versionné après publication | Traçabilité |
| Paiement | Référence unique et idempotence | Éviter les doublons |
| Clôture | Année en lecture seule | Préserver l'historique |

Les décisions métier restent à valider par la direction avant implémentation.