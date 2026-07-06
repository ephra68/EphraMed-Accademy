# AI Service - Assistant Pédagogique Médical

Service d'intelligence artificielle pour la plateforme EphraMed Academy. Utilise OpenAI GPT-4o-mini pour fournir des fonctionnalités pédagogiques avancées.

## 🎯 Vue d'ensemble

L'AI Service est un assistant pédagogique intelligent qui aide les étudiants en médecine à apprendre plus efficacement grâce à l'intelligence artificielle.

## ✨ Fonctionnalités

### 1. Chat pédagogique
- Questions-réponses contextuelles
- Support des cours et quiz
- Explications détaillées
- Historique des conversations

### 2. Résumé automatique
- Résumé de cours et PDF
- Extraction des points clés
- Longueur configurable
- Structure hiérarchique

### 3. Explication de chapitres
- Explication détaillée de concepts
- 3 niveaux de difficulté (basic, intermediate, advanced)
- Exemples cliniques
- Analogies pédagogiques

### 4. Génération de flashcards
- Cartes de révision automatiques
- Format Q/R
- Différents niveaux de difficulté
- Catégorisation

### 5. Génération d'exercices
- QCM (questions à choix multiples)
- Questions ouvertes
- Mode mixte
- Difficulté adaptative

### 6. Correction automatique
- Évaluation des réponses
- Feedback détaillé
- Conseils d'amélioration
- Score automatique

### 7. Recommandation de cours
- Recommandations personnalisées
- Basé sur le profil utilisateur
- Justification des choix
- Ordre de progression

### 8. Détection des difficultés
- Analyse des performances
- Identification des points faibles
- Catégorisation des difficultés
- Suggestions d'amélioration

### 9. Génération de parcours personnalisés
- Parcours d'apprentissage sur mesure
- Objectifs hebdomadaires
- Activités variées
- Points de contrôle

## 🏗️ Architecture

### Structure du service

```
backend/ai-service/
├── src/
│   └── index.ts          # Service principal (4004)
├── package.json
├── tsconfig.json
└── README.md
```

### Architecture extensible

```
┌─────────────────────────────────────────┐
│         AI Service (Express)            │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────────────┐  ┌───────────────┐  │
│  │   Routes     │  │   Prompts     │  │
│  │   Handler    │  │   Builders    │  │
│  └──────────────┘  └───────────────┘  │
│                                         │
│  ┌──────────────┐  ┌───────────────┐  │
│  │   OpenAI     │  │   Database    │  │
│  │   Client     │  │   (Prisma)    │  │
│  └──────────────┘  └───────────────┘  │
│                                         │
└─────────────────────────────────────────┘
```

### Flux de données

```
Client Request
    ↓
Route Handler (Zod validation)
    ↓
Prompt Builder (contexte + instructions)
    ↓
OpenAI Client (GPT-4o-mini)
    ↓
Response Parser (JSON extraction)
    ↓
Database Query (if needed)
    ↓
Response to Client
```

## 📡 API Endpoints

### Chat
```http
POST /chat
Content-Type: application/json

{
  "message": "Qu'est-ce que l'hypertension ?",
  "context": {
    "courseId": "optional-course-id",
    "quizId": "optional-quiz-id"
  }
}

Response:
{
  "reply": "L'hypertension est...",
  "model": "gpt-4o-mini"
}
```

### Résumé
```http
POST /summarize
Content-Type: application/json

{
  "courseId": "course-id",
  "maxLength": 500
}

Response:
{
  "summary": "Résumé structuré...",
  "courseId": "course-id",
  "courseTitle": "Titre du cours",
  "model": "gpt-4o-mini"
}
```

### Explication
```http
POST /explain
Content-Type: application/json

{
  "courseId": "course-id",
  "chapter": "Physiologie cardiaque",
  "detailLevel": "intermediate"
}

Response:
{
  "explanation": "Explication détaillée...",
  "chapter": "Physiologie cardiaque",
  "detailLevel": "intermediate",
  "model": "gpt-4o-mini"
}
```

### Flashcards
```http
POST /flashcards
Content-Type: application/json

{
  "courseId": "course-id",
  "count": 10,
  "difficulty": "medium"
}

Response:
{
  "flashcards": [
    {
      "question": "Qu'est-ce que...",
      "answer": "C'est...",
      "category": "anatomie"
    }
  ],
  "courseId": "course-id",
  "model": "gpt-4o-mini"
}
```

### Exercices
```http
POST /exercises
Content-Type: application/json

{
  "courseId": "course-id",
  "exerciseType": "mixed",
  "count": 5,
  "difficulty": "medium"
}

Response:
{
  "exercises": [
    {
      "type": "qcm",
      "question": "Question...",
      "choices": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "explanation": "Explication...",
      "points": 1
    }
  ],
  "courseId": "course-id",
  "model": "gpt-4o-mini"
}
```

### Correction
```http
POST /correct
Content-Type: application/json

{
  "questionId": "question-id",
  "userAnswer": "Réponse de l'étudiant",
  "correctAnswer": "Bonne réponse",
  "context": "Contexte optionnel"
}

Response:
{
  "correction": "Évaluation détaillée...",
  "score": 100,
  "isCorrect": true,
  "model": "gpt-4o-mini"
}
```

### Recommandations
```http
POST /recommend
Content-Type: application/json

{
  "userId": "user-id",
  "limit": 5
}

Response:
{
  "recommendations": [
    {
      "courseId": "course-id",
      "title": "Titre du cours",
      "reason": "Raison de la recommandation",
      "priority": 1,
      "estimatedDuration": "2h"
    }
  ],
  "generalAdvice": "Conseil général...",
  "userId": "user-id",
  "model": "gpt-4o-mini"
}
```

### Détection des difficultés
```http
POST /detect-difficulties
Content-Type: application/json

{
  "userId": "user-id",
  "courseId": "optional-course-id"
}

Response:
{
  "difficulties": [
    {
      "topic": "Physiologie",
      "severity": "medium",
      "type": "conceptual",
      "suggestions": ["Revoir le chapitre 3", "Faire des exercices"]
    }
  ],
  "overallAssessment": "Évaluation générale",
  "recommendations": ["Conseil 1", "Conseil 2"],
  "userId": "user-id",
  "model": "gpt-4o-mini"
}
```

### Parcours personnalisé
```http
POST /learning-path
Content-Type: application/json

{
  "userId": "user-id",
  "goal": "Devenir médecin généraliste",
  "duration": 30
}

Response:
{
  "title": "Parcours vers la médecine générale",
  "description": "Description...",
  "totalDays": 30,
  "weeks": [
    {
      "weekNumber": 1,
      "theme": "Fondamentaux",
      "objectives": ["Objectif 1"],
      "activities": [
        {
          "day": 1,
          "type": "course",
          "title": "Titre",
          "description": "Description",
          "duration": "2h"
        }
      ],
      "checkpoint": "Point de contrôle"
    }
  ],
  "tips": ["Conseil 1"],
  "userId": "user-id",
  "model": "gpt-4o-mini"
}
```

### Génération de quiz
```http
POST /generate-quiz
Content-Type: application/json

{
  "courseId": "course-id",
  "title": "Quiz sur l'anatomie",
  "level": "intermediate",
  "questionCount": 5,
  "durationSeconds": 600
}

Response:
{
  "quiz": {
    "courseId": "course-id",
    "title": "Quiz sur l'anatomie",
    "description": "QCM généré par IA...",
    "durationSeconds": 600,
    "level": "intermediate",
    "questions": [...]
  },
  "model": "gpt-4o-mini"
}
```

## 🔧 Configuration

### Variables d'environnement

```env
# .env
OPENAI_API_KEY=sk-...  # Clé API OpenAI
AI_SERVICE_PORT=4004
```

### Installation

```bash
cd backend/ai-service
pnpm install
```

### Démarrage

```bash
# Development
pnpm dev

# Production
pnpm start
```

## 🎨 Prompts Architecture

### Prompt Builders

Chaque fonctionnalité a son propre prompt builder qui structure les instructions pour GPT-4o-mini:

1. **buildChatPrompt**: Questions-réponses générales
2. **buildSummarizePrompt**: Résumé de contenu
3. **buildExplainChapterPrompt**: Explication détaillée
4. **buildFlashcardsPrompt**: Génération de flashcards
5. **buildExercisesPrompt**: Génération d'exercices
6. **buildCorrectionPrompt**: Correction de réponses
7. **buildRecommendationPrompt**: Recommandations personnalisées
8. **buildDifficultyDetectionPrompt**: Analyse des difficultés
9. **buildLearningPathPrompt**: Parcours personnalisés

### Bonnes pratiques

- **System prompts**: Rôles clairs (professeur, assistant, etc.)
- **Context injection**: Ajout du contexte utilisateur/cours
- **Temperature**: Ajustée selon le type de réponse (0.5-0.8)
- **Max tokens**: Limité pour contrôler les coûts
- **JSON mode**: Instructions pour retourner du JSON valide

## 🔒 Sécurité

### Validation
- Toutes les entrées sont validées avec Zod
- Schémas stricts pour chaque endpoint
- Limitation de la taille des requêtes (2mb)

### Rate Limiting
- À implémenter au niveau de l'API Gateway
- Limiter les appels à OpenAI pour contrôler les coûts

### Gestion des erreurs
- Messages d'erreur génériques
- Logging des erreurs OpenAI
- Mode simulation sans API key

## 🧪 Tests

### Tests unitaires

```bash
pnpm test
```

### Tests d'intégration

```bash
# Tester le chat
curl -X POST http://localhost:4004/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Qu'\''est-ce que l'\''hypertension ?"
  }'

# Tester la génération de flashcards
curl -X POST http://localhost:4004/flashcards \
  -H "Content-Type: application/json" \
  -d '{
    "courseId": "course-id",
    "count": 5
  }'
```

## 📊 Monitoring

### Métriques à suivre

- Nombre d'appels par endpoint
- Temps de réponse moyen
- Taux d'erreur OpenAI
- Coûts API (tokens utilisés)
- Satisfaction utilisateur

### Logs

```typescript
console.error("OpenAI API error:", response.status, errorBody);
```

## 🚀 Déploiement

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN pnpm install --frozen-lockfile
COPY . .
EXPOSE 4004
CMD ["pnpm", "start"]
```

### Variables d'environnement production

```env
OPENAI_API_KEY=sk-...
NODE_ENV=production
AI_SERVICE_PORT=4004
```

## 🔄 Évolutions futures

### Court terme
- [ ] Extraction de texte depuis PDF (pdf-parse)
- [ ] Cache des réponses (Redis)
- [ ] Historique des conversations
- [ ] Support multilingue

### Moyen terme
- [ ] Fine-tuning de modèles
- [ ] Embeddings pour recherche sémantique
- [ ] Analytics d'apprentissage
- [ ] Recommandations collaboratives

### Long terme
- [ ] Support d'autres modèles (Claude, Gemini)
- [ ] Génération d'images médicales
- [ ] Simulation de cas cliniques
- [ ] Tutorat adaptatif intelligent

## 📝 Notes

- **Modèle**: GPT-4o-mini (optimisé pour le coût)
- **Langue**: Français (peut être étendu)
- **Domaine**: Médical (peut être généralisé)
- **Coût**: ~$0.01 par requête (à vérifier)

## 🤝 Contribution

Voir le README principal du projet.

**Dernière mise à jour**: 2026-02-07
**Version**: 2.0.0 (Assistant Pédagogique)