# Système de Gamification EphraMed Academy

Système complet de gamification pour motiver et récompenser les étudiants dans leur parcours d'apprentissage.

## 📚 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Fonctionnalités](#fonctionnalités)
3. [Architecture](#architecture)
4. [Modèles de données](#modèles-de-données)
5. [API Endpoints](#api-endpoints)
6. [Composants Frontend](#composants-frontend)
7. [Intégration](#intégration)
8. [Installation](#installation)

## 🎯 Vue d'ensemble

Le système de gamification transforme l'apprentissage en expérience engageante avec:

- **XP (Points d'expérience)**: Gagnez des points en complétant des activités
- **Niveaux**: Progressez à travers 100 XP par niveau
- **Badges**: Collectionnez des badges pour vos accomplissements
- **Classements**: Comparez-vous aux autres étudiants
- **Succès**: Atteignez des objectifs à long terme
- **Défis**: Relevez des défis quotidiens/hebdomadaires
- **Série quotidienne**: Maintenez votre streak de connexion
- **Récompenses**: Dépensez vos XP dans la boutique

## ✨ Fonctionnalités

### 1. Système d'XP

**Sources d'XP:**
- 📚 Cours complété: +50 XP
- ✅ Quiz complété: +30 XP
- 🏆 Quiz parfait (100%): +100 XP
- 🔥 Connexion quotidienne: +10 XP
- ⚡ Bonus série: +20 XP par jour
- 💬 Message chat IA: +5 XP
- 🎴 Flashcard révisée: +3 XP
- 📝 Exercice complété: +25 XP

**Calcul de niveau:**
```
Niveau = floor(totalXp / 100) + 1
```

### 2. Niveaux

- 100 XP requis par niveau
- Progression visible avec barre de progression
- Récompenses automatiques à chaque level up

### 3. Badges

**Raretés:**
- 🥉 **Common** (Commun): Badges basiques
- 🥈 **Rare** (Rare): Badges plus difficiles
- 🥇 **Epic** (Épique): Badges très difficiles
- 💎 **Legendary** (Légendaire): Badges extrêmement rares

**Critères:**
- Niveau atteint
- XP total
- Série de jours
- Actions spécifiques

### 4. Classement (Leaderboard)

**Périodes:**
- 📅 Daily (quotidien)
- 📆 Weekly (hebdomadaire)
- 🗓️ Monthly (mensuel)
- 🏆 All (tous les temps)

**Top 100** affiché avec rangs et récompenses

### 5. Succès (Achievements)

**Catégories:**
- 📖 Learning: Compléter des cours/quiz
- 🔥 Streak: Série de connexions
- 🤝 Social: Interactions
- 🔍 Exploration: Explorer le contenu

**Difficultés:**
- Easy, Medium, Hard

### 6. Défis (Challenges)

**Types:**
- 📅 Daily: Renouvelés chaque jour
- 📆 Weekly: Renouvelés chaque semaine
- ⭐ Special: Événements spéciaux

**Récompenses:** XP bonus

### 7. Série quotidienne (Daily Streak)

- Connexion quotidienne maintient la série
- Bonus XP exponentiel
- Record personnel sauvegardé
- Badges pour milestones (7, 30, 100 jours)

### 8. Récompenses (Rewards)

**Types:**
- 🏅 Badges exclusifs
- 👑 Titres spéciaux
- 🎨 Avatars personnalisés
- 📚 Accès cours premium

**Coût:** En XP, selon la rareté

## 🏗️ Architecture

### Stack technique

**Backend:**
- Node.js + Express
- Prisma (PostgreSQL)
- Zod (validation)
- Winston (logging)

**Frontend:**
- React + TypeScript
- Tailwind CSS
- Composants réutilisables

### Architecture Clean

```
┌─────────────────────────────────────────┐
│         Gamification Service            │
│              (Port 4007)                │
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
└─────────────────────────────────────────┘
```

## 📊 Modèles de données

### UserLevel
```typescript
{
  userId: string
  level: number
  xp: number
  xpToNext: number
  totalXp: number
}
```

### Badge
```typescript
{
  name: string
  description: string
  icon: string
  category: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  xpReward: number
  criteria: Json
}
```

### UserBadge
```typescript
{
  userId: string
  badgeId: string
  earnedAt: DateTime
}
```

### Achievement
```typescript
{
  name: string
  description: string
  icon: string
  category: string
  difficulty: 'easy' | 'medium' | 'hard'
  xpReward: number
  criteria: Json
}
```

### UserAchievement
```typescript
{
  userId: string
  achievementId: string
  progress: number
  target: number
  completed: boolean
  completedAt: DateTime?
}
```

### DailyStreak
```typescript
{
  userId: string
  streakDays: number
  lastActivity: DateTime
  maxStreak: number
}
```

### Challenge
```typescript
{
  title: string
  description: string
  type: 'daily' | 'weekly' | 'special'
  difficulty: 'easy' | 'medium' | 'hard'
  xpReward: number
  requirements: Json
  startDate: DateTime
  endDate: DateTime
}
```

### UserChallenge
```typescript
{
  userId: string
  challengeId: string
  progress: number
  target: number
  completed: boolean
  completedAt: DateTime?
}
```

### Reward
```typescript
{
  name: string
  description: string
  type: 'badge' | 'title' | 'avatar' | 'course'
  icon: string
  cost: number
  requirements: Json
}
```

### UserReward
```typescript
{
  userId: string
  rewardId: string
  redeemedAt: DateTime
}
```

### LeaderboardEntry
```typescript
{
  userId: string
  xp: number
  level: number
  rank: number?
  period: 'daily' | 'weekly' | 'monthly' | 'all'
}
```

## 📡 API Endpoints

### XP
- `POST /xp/add` - Ajouter de l'XP

### Profile
- `GET /profile/:userId` - Profil utilisateur

### Leaderboard
- `GET /leaderboard` - Classement

### Badges
- `GET /badges` - Tous les badges
- `GET /badges/:userId` - Badges de l'utilisateur

### Achievements
- `GET /achievements/:userId` - Succès de l'utilisateur

### Streak
- `GET /streak/:userId` - Série quotidienne
- `POST /streak/update` - Mettre à jour la série

### Challenges
- `GET /challenges` - Défis disponibles
- `GET /challenges/:userId` - Défis de l'utilisateur
- `POST /challenges/start` - Commencer un défi
- `POST /challenges/update-progress` - Mettre à jour progression

### Rewards
- `GET /rewards` - Récompenses disponibles
- `GET /rewards/:userId` - Récompenses de l'utilisateur
- `POST /rewards/redeem` - Échanger une récompense

### Stats
- `GET /stats/:userId` - Statistiques

## 🎨 Composants Frontend

### XpProgressBar
```tsx
<XpProgressBar 
  currentXp={75}
  xpToNext={25}
  level={5}
/>
```

### BadgeGrid
```tsx
<BadgeGrid 
  badges={userBadges}
  showEarnedDate={true}
/>
```

### Leaderboard
```tsx
<Leaderboard 
  entries={leaderboardEntries}
  currentUserId={userId}
/>
```

### DailyStreak
```tsx
<DailyStreak 
  streak={userStreak}
/>
```

### Challenges
```tsx
<Challenges 
  challenges={userChallenges}
/>
```

### RewardsShop
```tsx
<RewardsShop 
  rewards={availableRewards}
  userXp={userXp}
  onRedeem={handleRedeem}
/>
```

## 🔄 Intégration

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

## 🚀 Installation

### Backend

```bash
# Installer les dépendances
cd backend/gamification-service
pnpm install

# Démarrer en développement
pnpm dev

# Démarrer en production
pnpm start
```

### Frontend

```bash
# Installer les dépendances
cd apps/web
pnpm install

# Utiliser les composants
import { XpProgressBar, BadgeGrid, Leaderboard } from '@/components/gamification';
```

## 📝 Configuration

### Variables d'environnement

```env
# .env
GAMIFICATION_SERVICE_PORT=4007
```

### Base de données

```bash
# Générer le client Prisma
pnpm prisma generate

# Appliquer les migrations
pnpm prisma migrate dev

# Peupler avec des données initiales
pnpm prisma db seed
```

## 🎮 Gameplay

### Boucle de jeu

```
1. Étudiant complète une activité (cours, quiz, etc.)
   ↓
2. Service métier appelle gamificationService.addXp()
   ↓
3. GamificationEngine calcule le niveau et vérifie les badges
   ↓
4. XP ajoutés, niveau mis à jour
   ↓
5. Badges et achievements vérifiés
   ↓
6. Leaderboard mis à jour
   ↓
7. Notification envoyée à l'utilisateur
   ↓
8. Interface mise à jour en temps réel
```

### Exemple complet

```typescript
// 1. Étudiant complète un quiz avec 100%
const score = 100;

// 2. Ajouter XP
await gamificationService.addXp(userId, 100, "quiz_perfect", quizId);

// 3. Mettre à jour la série
await gamificationService.updateStreak(userId);

// 4. Vérifier les badges
await gamificationService.checkBadges(userId);

// 5. Récupérer le profil mis à jour
const profile = await gamificationService.getProfile(userId);

// 6. Afficher les notifications
if (profile.leveledUp) {
  showNotification(`Félicitations ! Niveau ${profile.newLevel} !`);
}
```

## 🎯 Points clés

### Motivation
- ✅ Progression visible
- ✅ Récompenses immédiates
- ✅ Objectifs clairs
- ✅ Compétition saine
- ✅ Reconnaissance

### Engagement
- ✅ Connexions quotidiennes
- ✅ Défis réguliers
- ✅ Contenu varié
- ✅ Social (leaderboard)

### Rétention
- ✅ Série quotidienne
- ✅ Objectifs à long terme
- ✅ Collection (badges)
- ✅ Progression permanente

## 📈 Métriques

### À suivre
- Nombre d'XP gagnés par jour
- Taux de complétion des défis
- Temps passé sur la plateforme
- Rétention (jours consécutifs)
- Taux d'engagement

### KPIs
- DAU (Daily Active Users)
- Streak moyen
- Badges par utilisateur
- Niveau moyen
- Taux de complétion

## 🔮 Évolutions futures

### Court terme
- [ ] Animations de level up
- [ ] Notifications push
- [ ] Partage social
- [ ] Saisons compétitives

### Moyen terme
- [ ] Guildes/Équipes
- [ ] Quêtes collaboratives
- [ ] Événements spéciaux
- [ ] Système de réputation

### Long terme
- [ ] NFT badges (optionnel)
- [ ] Tournois
- [ ] Marketplace
- [ ] Système de parrainage

## 📚 Documentation

- **README.md**: Guide du service
- **GAMIFICATION.md**: Ce fichier (vue d'ensemble)
- **API.md**: Documentation API détaillée

## 🤝 Contribution

Voir le README principal du projet.

**Dernière mise à jour**: 2026-02-07
**Version**: 1.0.0