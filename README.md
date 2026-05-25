# EphraMed Academy

Plateforme intelligente d'apprentissage medical pour les etudiants, enseignants et administrateurs.

## Vision

Centraliser les cours medicaux, faciliter les revisions, preparer les examens et integrer une IA educative adaptee au contexte francophone africain.

## Architecture

```text
apps/web, apps/mobile, apps/admin-dashboard
        |
        v
backend/api-gateway
        |
        +-- auth-service
        +-- quiz-service
        +-- course-service
        +-- ai-service
        +-- notification-service
        |
        v
PostgreSQL + Redis + Supabase Storage + Firebase FCM
```

## Structure

```text
apps/
  web/
  mobile/
  admin-dashboard/
backend/
  api-gateway/
  auth-service/
  quiz-service/
  ai-service/
  course-service/
  notification-service/
packages/
  shared-types/
  ui-components/
  utilities/
infrastructure/
  docker/
  nginx/
  ci-cd/
docs/
scripts/
```

## MVP

Priorite initiale:

- Authentification et roles utilisateur
- Dashboard etudiant
- Upload et lecture PDF
- QCM simple
- Resultats QCM

Fonctionnalites suivantes:

- Assistant IA
- Notifications
- Classement
- Analytics
- Mobile et mode hors ligne

## Demarrage developpement

```powershell
pnpm install
pnpm dev
```

Chaque service expose un endpoint `/health` pour faciliter les tests locaux et le monitoring.
