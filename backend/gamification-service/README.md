# Gamification Service - Système de Gamification

Service de gamification pour EphraMed Academy. Système complet avec XP, niveaux, badges, classements, succès, défis, série quotidienne et récompenses.

## 🎯 Vue d'ensemble

Le service de gamification motive les étudiants en récompensant leur engagement et leurs progrès dans l'apprentissage.

## ✨ Fonctionnalités

### 1. Système d'XP (Points d'expérience)
- Gagnez des XP en complétant des activités
- Progression vers de nouveaux niveaux
- Récompenses automatiques

### 2. Niveaux
- 100 XP par niveau
- Progression visible
- Récompenses de niveau

### 3. Badges
- Badges de collection
- Critères variés (niveau, XP, série)
- Raretés (common, rare, epic, legendary)

### 4. Classement (Leaderboard)
- Classement général
- Périodes (daily, weekly, monthly, all)
- Top 100

### 5. Succès (Achievements)
- Objectifs à long terme
- Progression tracked
- Récompenses XP

### 6. Défis (Challenges)
- Défis quotidiens/hebdomadaires
- Progression tracked
- Récompenses XP

### 7. Série quotidienne (Daily Streak)
- Connexions quotidiennes
- Bonus de série
- Records personnels

### 8. Récompenses (Rewards)
- Boutique de récompenses
- Dépensez vos XP
- Récompenses exclusives

## 🏗️ Architecture

### Structure du service

```
backend/gamification-service/
├── src/
│   └── index.ts          # Service principal (4007)
├── package.json
└── README.md
```

### Architecture Clean

```
┌─────────────────────────────────────────┐
│         Gamification Service            │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────────────┐  ┌───────────────┐  │
│  │   Routes     │  │   Engine      │  │
│  │   Layer      │  │   (Business)  │  │
│  └──────────────┘  └───────────────┘  │
│                                         │
│  ┌──────────────┐  ┌───────────────┐  │
│  │   Schemas    │  │   Database    │  │
│  │   (Zod)      │  │   (Prisma)    │  │
│  └──────────────┘  └───────────────┘  │
│                                         │
└─────────────────────────────────────────┘
```

### Composants

1. **Routes Layer**: Gestion des requêtes HTTP
2. **GamificationEngine**: Logique métier centrale
3. **Schemas**: Validation avec Zod
4. **Database**: Accès aux données via Prisma

## 📡 API Endpoints

### XP

```http
POST /xp/add
Content-Type: application/json

{
  "userId": "user-id",
  "amount": 50,
  "source": "course_completed",
  "sourceId": "optional-source-id"
}

Response:
{
  "success": true,
  "xpAdded": 50,
  "newTotalXp": 150,
  "newLevel": 2,
  "leveledUp": true,
  "message": "Félicitations ! Vous avez atteint le niveau 2 !"
}
```

### Profile

```http
GET /profile/:userId

Response:
{
  "profile": {
    "level": 5,
    "xp": 75,
    "xpToNext": 25,
    "totalXp": 475,
    "badges": [...],
    "achievements": [...],
    "streak": {...},
    "rank": 42
  }
}
```

### Leaderboard

```http
GET /leaderboard?period=all&limit=10

Response:
{
  "leaderboard": [
    {
      "rank": 1,
      "userId": "user-id",
      "user": { "email": "user@example.com", "role": "student" },
      "xp": 1500,
      "level": 16
    }
  ]
}
```

### Badges

```http
GET /badges

Response:
{
  "badges": [
    {
      "id": "badge-id",
      "name": "Premier pas",
      "description": "Compléter votre premier cours",
      "icon": "🎓",
      "category": "learning",
      "rarity": "common",
      "xpReward": 50
    }
  ]
}
```

```http
GET /badges/:userId

Response:
{
  "badges": [
    {
      "badge": { ... },
      "earnedAt": "2026-02-07T10:00:00Z"
    }
  ]
}
```

### Achievements

```http
GET /achievements/:userId

Response:
{
  "achievements": [
    {
      "achievement": { ... },
      "progress": 5,
      "target": 7,
      "completed": true,
      "completedAt": "2026-02-07T10:00:00Z"
    }
  ]
}
```

### Streak

```http
GET /streak/:userId

Response:
{
  "streak": {
    "streakDays": 7,
    "lastActivity": "2026-02-07T10:00:00Z",
    "maxStreak": 14
  }
}
```

```http
POST /streak/update
Content-Type: application/json

{
  "userId": "user-id"
}

Response:
{
  "success": true,
  "streak": { ... },
  "message": "Incroyable ! 7 jours consécutifs !"
}
```

### Challenges

```http
GET /challenges

Response:
{
  "challenges": [
    {
      "id": "challenge-id",
      "title": "Défi quotidien",
      "description": "Compléter 2 quiz",
      "type": "daily",
      "difficulty": "easy",
      "xpReward": 100,
      "requirements": { "target": 2 }
    }
  ]
}
```

```http
POST /challenges/start
Content-Type: application/json

{
  "userId": "user-id",
  "challengeId": "challenge-id"
}

Response:
{
  "challenge": {
    "id": "user-challenge-id",
    "progress": 0,
    "target": 2,
    "completed": false
  }
}
```

```http
POST /challenges/update-progress
Content-Type: application/json

{
  "userId": "user-id",
  "challengeId": "challenge-id",
  "progress": 2
}

Response:
{
  "challenge": { ... },
  "completed": true
}
```

### Rewards

```http
GET /rewards

Response:
{
  "rewards": [
    {
      "id": "reward-id",
      "name": "Badge exclusif",
      "description": "Un badge spécial",
      "type": "badge",
      "icon": "⭐",
      "cost": 500
    }
  ]
}
```

```http
POST /rewards/redeem
Content-Type: application/json

{
  "userId": "user-id",
  "rewardId": "reward-id"
}

Response:
{
  "reward": {
    "id": "user-reward-id",
    "reward": { ... },
    "redeemedAt": "2026-02-07T10:00:00Z"
  }
}
```

### Stats

```http
GET /stats/:userId

Response:
{
  "profile": { ... },
  "stats": {
    "totalBadges": 12,
    "totalAchievements": 5,
    "currentStreak": 7,
    "maxStreak": 14,
    "activeChallenges": 2
  }
}
```

## 🎮 Système d'XP

### Sources d'XP

```typescript
const XP_REWARDS = {
  COURSE_COMPLETED: 50,      // Compléter un cours
  QUIZ_COMPLETED: 30,        // Compléter un quiz
  QUIZ_PERFECT: 100,         // Quiz parfait (100%)
  DAILY_LOGIN: 10,           // Connexion quotidienne
  STREAK_BONUS: 20,          // Bonus par jour de série
  CHAT_MESSAGE: 5,           // Message au chat IA
  FLASHCARD_REVIEWED: 3,     // Flashcard révisée
  EXERCISE_COMPLETED: 25     // Exercice complété
};
```

### Calcul de niveau

```typescript
// 100 XP par niveau
const XP_PER_LEVEL = 100;

// Niveau = floor(totalXp / 100) + 1
// Exemple: 475 XP → Niveau 5 (475 / 100 = 4.75 → floor = 4 + 1)
```

### Progression

```
Niveau 1: 0-99 XP
Niveau 2: 100-199 XP
Niveau 3: 200-299 XP
...
Niveau N: (N-1)*100 à N*100-1 XP
```

## 🏆 Badges

### Raretés

- **Common** (Commun): Badges basiques
- **Rare** (Rare): Badges plus difficiles
- **Epic** (Épique): Badges très difficiles
- **Legendary** (Légendaire): Badges extrêmement rares

### Critères

```json
{
  "type": "level",
  "level": 10
}
```

```json
{
  "type": "xp",
  "xp": 1000
}
```

```json
{
  "type": "streak",
  "days": 30
}
```

## 🎯 Achievements

### Catégories

- **Learning**: Compléter des cours, quiz
- **Streak**: Série de connexions
- **Social**: Interactions sociales
- **Exploration**: Explorer le contenu

### Difficultés

- **Easy**: Facile
- **Medium**: Moyen
- **Hard**: Difficile

## ⚡ Défis

### Types

- **Daily**: Quotidiens (renouvelés chaque jour)
- **Weekly**: Hebdomadaires (renouvelés chaque semaine)
- **Special**: Spéciaux (événements)

### Exemples

```json
{
  "title": "Défi quotidien",
  "description": "Compléter 2 quiz",
  "type": "daily",
  "difficulty": "easy",
  "xpReward": 100,
  "requirements": {
    "type": "quiz_completed",
    "target": 2
  }
}
```

## 🔥 Série quotidienne

### Mécanique

- Connexion quotidienne = +1 jour
- 2 jours consécutifs requis pour commencer
- Bonus XP par jour de série
- Record personnel sauvegardé

### Bonus

```
Jour 2: 20 XP
Jour 3: 40 XP
Jour 4: 60 XP
...
Jour N: N * 20 XP
```

## 🎁 Récompenses

### Types

- **Badge**: Badges exclusifs
- **Title**: Titres spéciaux
- **Avatar**: Avatars personnalisés
- **Course**: Accès à des cours premium

### Coût

Les récompenses coûtent des XP. Plus la récompense est rare, plus le coût est élevé.

## 🔧 Configuration

### Variables d'environnement

```env
# .env
GAMIFICATION_SERVICE_PORT=4007
```

### Installation

```bash
cd backend/gamification-service
pnpm install
```

### Démarrage

```bash
# Development
pnpm dev

# Production
pnpm start
```

## 🧪 Tests

### Tests unitaires

```bash
pnpm test
```

### Tests d'intégration

```bash
# Ajouter de l'XP
curl -X POST http://localhost:4007/xp/add \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-id",
    "amount": 50,
    "source": "course_completed"
  }'

# Voir le profil
curl http://localhost:4007/profile/user-id

# Voir le leaderboard
curl http://localhost:4007/leaderboard?period=all&limit=10
```

## 📊 Intégration avec les autres services

### Course Service (4003)

```typescript
// Quand un cours est complété
await gamificationService.addXp(userId, 50, "course_completed", courseId);
await gamificationEngine.updateDailyStreak(userId);
await gamificationEngine.checkBadges(userId);
```

### Quiz Service (4002)

```typescript
// Quand un quiz est complété
const xp = score === 100 ? 100 : 30;
await gamificationService.addXp(userId, xp, "quiz_completed", quizId);
```

### AI Service (4004)

```typescript
// Quand un message est envoyé
await gamificationService.addXp(userId, 5, "chat_message", messageId);
```

## 🎨 Frontend Components

### Composants React

```tsx
// Profile Card
<GamificationProfile userId={userId} />

// XP Progress Bar
<XpProgressBar currentXp={75} xpToNext={25} />

// Badge Grid
<BadgeGrid userId={userId} />

// Leaderboard
<Leaderboard period="all" limit={10} />

// Daily Streak
<DailyStreak userId={userId} />

// Active Challenges
<ActiveChallenges userId={userId} />

// Rewards Shop
<RewardsShop userId={userId} />
```

### Mobile Components

```tsx
// Gamification Tab
<GamificationTab />

// Profile Screen
<ProfileScreen />

// Leaderboard Screen
<LeaderboardScreen />

// Challenges Screen
<ChallengesScreen />

// Rewards Screen
<RewardsScreen />
```

## 🚀 Évolutions futures

### Court terme
- [ ] Animations de level up
- [ ] Notifications de badges
- [ ] Partage social
- [ ] Saisons

### Moyen terme
- [ ] Guildes/Équipes
- [ ] Quêtes
- [ ] Événements spéciaux
- [ ] Système de réputation

### Long terme
- [ ] NFT badges (optionnel)
- [ ] Tournois
- [ ] Système de parrainage
- [ ] Marketplace

## 📝 Notes

- **XP par niveau**: 100 XP
- **Modèle**: Extensible et configurable
- **Performance**: Optimisé avec Prisma
- **Cache**: À implémenter (Redis)

## 🤝 Contribution

Voir le README principal du projet.

**Dernière mise à jour**: 2026-02-07
**Version**: 1.0.0