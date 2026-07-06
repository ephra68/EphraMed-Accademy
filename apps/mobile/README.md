# EphraMed Academy - Application Mobile

Application mobile React Native avec Expo pour la plateforme d'apprentissage EphraMed Academy.

## 📱 Fonctionnalités

### Authentification
- ✅ Login avec email/mot de passe
- ✅ Inscription avec sélection de rôle (student/teacher/admin)
- ✅ Refresh token automatique
- ✅ Stockage sécurisé avec Expo SecureStore
- ✅ Gestion d'état avec Zustand

### Dashboard
- 📊 Vue d'ensemble des cours
- 📈 Progression de l'utilisateur
- 📋 Accès rapide aux fonctionnalités

### Cours
- 📚 Liste des cours disponibles
- 📖 Détail d'un cours avec PDF
- 📥 Upload de PDF vers Supabase Storage
- 🗂️ Organisation par catégories

### Quiz
- ❓ Quiz interactifs par cours
- ⏱️ Timer par question
- 📊 Résultats détaillés
- 📈 Historique des tentatives

### Chat IA
- 🤖 Assistant IA intégré
- 💬 Questions/réponses contextuelles
- 📚 Basé sur le contenu des cours
- 💾 Historique des conversations

### Notifications
- 🔔 Notifications push
- 📬 Liste des notifications
- ✅ Marquage comme lu
- 🗑️ Suppression

### Profil
- 👤 Informations utilisateur
- 📊 Statistiques
- ⚙️ Gestion du compte

### Paramètres
- 🌓 Mode sombre/clair
- 🔔 Gestion des notifications
- 🔒 Sécurité
- 📱 Préférences

## 🏗️ Architecture

### Structure du projet

```
apps/mobile/
├── src/
│   ├── app/                    # Navigation et écrans (Expo Router)
│   │   ├── _layout.tsx        # Layout principal
│   │   ├── index.tsx          # Écran de splash/redirection
│   │   ├── (auth)/            # Groupe d'authentification
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   └── (dashboard)/       # Groupe dashboard
│   │       ├── _layout.tsx    # Tab navigation
│   │       ├── index.tsx      # Dashboard home
│   │       ├── courses/       # Écrans des cours
│   │       ├── quizzes/       # Écrans des quiz
│   │       ├── chat/          # Chat IA
│   │       ├── notifications/ # Notifications
│   │       ├── profile/       # Profil utilisateur
│   │       └── settings/      # Paramètres
│   ├── components/            # Composants réutilisables
│   │   ├── ui/                # Composants UI de base
│   │   ├── forms/             # Formulaires
│   │   └── cards/             # Cartes d'affichage
│   ├── constants/             # Constantes
│   │   ├── Colors.ts          # Couleurs
│   │   ├── Typography.ts      # Typographie
│   │   └── api.ts             # URLs API
│   ├── hooks/                 # Hooks personnalisés
│   │   ├── useColorScheme.ts
│   │   ├── useAuth.ts
│   │   └── useApi.ts
│   ├── services/              # Services
│   │   ├── api.ts             # Service API avec Axios
│   │   ├── auth.ts            # Service d'authentification
│   │   ├── storage.ts         # Service de stockage
│   │   └── notifications.ts   # Service de notifications
│   ├── stores/                # State management (Zustand)
│   │   ├── authStore.ts       # Store d'authentification
│   │   ├── courseStore.ts     # Store des cours
│   │   ├── quizStore.ts       # Store des quiz
│   │   └── notificationStore.ts # Store des notifications
│   ├── types/                 # Types TypeScript
│   │   ├── auth.ts
│   │   ├── course.ts
│   │   ├── quiz.ts
│   │   └── notification.ts
│   └── utils/                 # Utilitaires
│       ├── validation.ts      # Validation de formulaires
│       ├── formatting.ts      # Formatage de dates/texte
│       └── errors.ts          # Gestion d'erreurs
├── assets/                    # Images, fonts, etc.
├── package.json
├── tsconfig.json
├── app.json                   # Configuration Expo
└── babel.config.js
```

### Stack technique

- **Framework**: React Native avec Expo SDK 50
- **Navigation**: Expo Router (file-based routing)
- **State Management**: Zustand
- **API Client**: Axios avec intercepteurs
- **Stockage sécurisé**: Expo SecureStore
- **Notifications**: Expo Notifications
- **PDF**: react-native-pdf
- **WebView**: react-native-webview
- **Icons**: react-native-vector-icons
- **Animations**: react-native-reanimated
- **Gestures**: react-native-gesture-handler

## 🔐 Gestion JWT

### Architecture

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Login     │─────▶│  Access     │─────▶│   API       │
│  Screen     │      │  Token      │      │  Request    │
└─────────────┘      │ (15 min)    │      └─────────────┘
                     └─────────────┘
                           │
                           │ Auto-refresh
                           ▼
                     ┌─────────────┐
                     │  Refresh    │
                     │  Token      │
                     │ (30 jours)  │
                     └─────────────┘
```

### Flux d'authentification

1. **Login/Register**:
   - Email + mot de passe
   - Reçoit accessToken (15min) + refreshToken (30 jours)
   - Stockage sécurisé dans Expo SecureStore

2. **Requêtes API**:
   - Intercepteur Axios ajoute le Bearer token
   - Si 401, tentative de refresh automatique
   - Si refresh échoue, déconnexion

3. **Refresh automatique**:
   - Détection du token expiré (401)
   - Appel à `/auth/refresh` avec le refresh token
   - Mise à jour des tokens stockés
   - Retry de la requête originale

### Sécurité

- ✅ Tokens stockés dans Expo SecureStore (chiffré)
- ✅ Refresh automatique transparent
- ✅ Déconnexion automatique si refresh échoue
- ✅ Pas de token dans le localStorage
- ✅ HTTPS obligatoire en production

## 🎨 Design System

### Couleurs

```typescript
const Colors = {
  light: {
    primary: '#2563eb',      // Bleu principal
    secondary: '#64748b',    // Gris secondaire
    background: '#f8fafc',   // Fond clair
    surface: '#ffffff',      // Surface blanche
    text: '#1e293b',         // Texte principal
    textSecondary: '#64748b', // Texte secondaire
    border: '#e2e8f0',       // Bordures
    error: '#ef4444',        // Erreur
    success: '#22c55e',      // Succès
    warning: '#f59e0b',      // Avertissement
  },
  dark: {
    // ... version sombre
  }
};
```

### Typographie

- **Titres**: Bold, 24-32px
- **Sous-titres**: SemiBold, 18-20px
- **Corps**: Regular, 14-16px
- **Légendes**: Regular, 12-14px

### Espacement

- **XS**: 4px
- **SM**: 8px
- **MD**: 16px
- **LG**: 24px
- **XL**: 32px

## 📡 API Backend

### Endpoints consommés

#### Authentification
- `POST /auth/login` - Connexion
- `POST /auth/register` - Inscription
- `POST /auth/refresh` - Refresh token
- `GET /auth/me` - Profil utilisateur

#### Cours
- `GET /courses` - Liste des cours
- `GET /courses/:id` - Détail d'un cours
- `POST /courses` - Créer un cours
- `PUT /courses/:id` - Modifier un cours
- `DELETE /courses/:id` - Supprimer un cours
- `POST /upload` - Upload PDF

#### Quiz
- `GET /quizzes` - Liste des quiz
- `GET /quizzes/:id` - Détail d'un quiz
- `POST /quizzes` - Créer un quiz
- `POST /quizzes/:id/submit` - Soumettre un quiz
- `GET /quizzes/results` - Résultats

#### Chat IA
- `POST /ai/chat` - Envoyer un message
- `GET /ai/chat/history` - Historique

#### Notifications
- `GET /notifications` - Liste des notifications
- `PATCH /notifications/:id/read` - Marquer comme lu
- `PATCH /notifications/read-all` - Tout marquer comme lu

## 🚀 Installation

### Prérequis

- Node.js >= 18
- npm ou pnpm
- Expo CLI
- iOS Simulator ou Android Emulator

### Étapes

1. **Installer les dépendances**:
   ```bash
   cd apps/mobile
   pnpm install
   ```

2. **Configurer les variables d'environnement**:
   ```bash
   cp .env.example .env
   ```
   
   ```env
   EXPO_PUBLIC_API_URL=http://localhost:4000
   ```

3. **Démarrer l'application**:
   ```bash
   pnpm start
   ```

4. **Lancer sur simulateur**:
   ```bash
   # iOS
   pnpm ios
   
   # Android
   pnpm android
   ```

## 📦 Build

### Development
```bash
pnpm start
```

### Production

```bash
# Build iOS
eas build --platform ios

# Build Android
eas build --platform android
```

## 🧪 Tests

```bash
# Tests unitaires
pnpm test

# Tests E2E (avec Detox)
pnpm test:e2e
```

## 📱 Écrans

### Authentification
- **Login**: Connexion avec email/mot de passe
- **Register**: Inscription avec email/mot de passe/rôle

### Dashboard
- Vue d'ensemble
- Statistiques
- Accès rapide

### Cours
- Liste des cours
- Détail d'un cours
- Lecteur PDF intégré
- Upload de PDF (teachers)

### Quiz
- Liste des quiz par cours
- Quiz interactif avec timer
- Résultats détaillés
- Historique

### Chat IA
- Interface de chat
- Messages contextuels
- Historique
- Suggestions

### Notifications
- Liste des notifications
- Détail
- Actions rapides

### Profil
- Informations utilisateur
- Statistiques
- Déconnexion

### Paramètres
- Thème (clair/sombre)
- Notifications
- Langue
- À propos

## 🔄 Intégration Backend

### Services utilisés

- **Auth Service** (4001): Authentification, JWT
- **Course Service** (4003): Cours, PDF
- **Quiz Service** (4002): Quiz, résultats
- **AI Service** (4004): Chat IA
- **Notification Service** (4005): Notifications
- **Admin Service** (4006): Administration

### Gateway

Toutes les requêtes passent par l'API Gateway (4000) qui route vers les services appropriés.

## 📊 State Management

### Stores Zustand

- **authStore**: Authentification, utilisateur
- **courseStore**: Cours, PDF
- **quizStore**: Quiz, résultats
- **notificationStore**: Notifications

### Persistance

- Tokens JWT: Expo SecureStore
- Préférences: AsyncStorage
- Cache: mémoire (Zustand)

## 🎯 Prochaines étapes

- [ ] Implémenter tous les écrans
- [ ] Ajouter les tests unitaires
- [ ] Ajouter les tests E2E
- [ ] Optimiser les performances
- [ ] Ajouter le support offline
- [ ] Implémenter les animations
- [ ] Ajouter les analytics
- [ ] Préparer le déploiement

## 📝 Notes

- L'application est en développement actif
- Les APIs backend doivent être déployées pour tester
- Supabase Storage est requis pour les uploads PDF
- Les notifications push nécessitent une configuration native

## 🤝 Contribution

Voir le README principal du projet pour les guidelines de contribution.

**Dernière mise à jour**: 2026-02-07
**Version**: 1.0.0