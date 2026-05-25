# Architecture Technique

## Objectif

Construire une plateforme modulaire capable de servir le web, le mobile et le back-office sans melanger les responsabilites metier.

## Clients

- `apps/web`: application etudiant/enseignant en Next.js.
- `apps/admin-dashboard`: back-office admin en Next.js.
- `apps/mobile`: application mobile Flutter.

## Backend

- `api-gateway`: point d'entree HTTP, securite, rate limiting et routage.
- `auth-service`: inscription, connexion, refresh token, reset mot de passe.
- `quiz-service`: creation, demarrage, soumission et resultats des QCM.
- `course-service`: gestion des cours, PDF, categories et favoris.
- `ai-service`: assistant IA, generation QCM, resumes et flashcards.
- `notification-service`: emails, push notifications et alertes examens.

## Donnees

- PostgreSQL pour les donnees relationnelles.
- Redis pour cache, sessions courtes et rate limiting distribue.
- Supabase Storage pour les PDF et contenus lourds.
- Firebase FCM pour les notifications mobiles.

## Principes

- Chaque service expose `/health`.
- Les contrats partages vivent dans `packages/shared-types`.
- Les helpers transverses vivent dans `packages/utilities`.
- Les secrets restent dans `.env`, jamais dans le depot.
