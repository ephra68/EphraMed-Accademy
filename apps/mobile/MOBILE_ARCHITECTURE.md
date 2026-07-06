# Architecture de l'Application Mobile EphraMed Academy

## 📱 Vue d'ensemble

Application mobile React Native avec Expo pour la plateforme d'apprentissage EphraMed Academy. Architecture moderne, propre et scalable.

## 🏗️ Structure du projet

```
apps/mobile/
├── src/
│   ├── app/                      # Expo Router (file-based routing)
│   │   ├── _layout.tsx          # Layout racine avec Stack Navigator
│   │   ├── index.tsx            # Écran de splash/redirection
│   │   ├── (auth)/              # Groupe authentification
│   │   │   ├── _layout.tsx
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   └── (dashboard)/         # Groupe dashboard (protégé)
│   │       ├── _layout.tsx      # Bottom Tabs Navigator
│   │       ├── index.tsx        # Dashboard home
│   │       ├── courses/
│   │       │   ├── index.tsx    # Liste des cours
│   │       │   └── [id].tsx     # Détail d'un cours
│   │       ├── quizzes/
│   │       │   ├── index.tsx    # Liste des quiz
│   │       │   └── [id].tsx     # Quiz détail
│   │       ├── chat/
│   │       │   └── index.tsx    # Chat IA
│   │       ├── notifications/
│   │       │   └── index.tsx    # Notifications
│   │       ├── profile/
│   │       │   └── index.tsx    # Profil utilisateur
│   │       └── settings/
│   │           └── index.tsx    # Paramètres
│   ├── components/              # Composants réutilisables
│   │   ├── ui/                  # Boutons, Inputs, Cards, etc.
│   │   ├── forms/               # Formulaires réutilisables
│   │   └── layout/              # Header, Footer, Navigation
│   ├── constants/               # Constantes de l'application
│   │   ├── Colors.ts            # Palette de couleurs
│   │   ├── Typography.ts        # Styles de texte
│   │   └── api.ts               # URLs et configurations API
│   ├── hooks/                   # Hooks personnalisés
│   │   ├── useColorScheme.ts    # Gestion du thème
│   │   ├── useAuth.ts           # Hook d'authentification
│   │   └── useApi.ts            # Hook pour les appels API
│   ├── services/                # Services métier
│   │   ├── api.ts               # Service API Axios
│   │   ├── auth.ts              # Service authentification
│   │   ├── storage.ts           # Service stockage local
│   │   └── notifications.ts     # Service notifications push
│   ├── stores/                  # State Management (Zustand)
│   │   ├── authStore.ts         # État authentification
│   │   ├── courseStore.ts       # État cours
│   │   ├── quizStore.ts         # État quiz
│   │   └── notificationStore.ts # État notifications
│   ├── types/                   # Types TypeScript
│   │   ├── auth.ts
│   │   ├── course.ts
│   │   ├── quiz.ts
│   │   └── notification.ts
│   └── utils/                   # Utilitaires
│       ├── validation.ts        # Validation de formulaires
│       ├── formatting.ts        # Formatage dates/texte
│       └── errors.ts            # Gestion d'erreurs
├── assets/                      # Images, fonts, icons
├── package.json
├── tsconfig.json
├── app.json                     # Configuration Expo
├── babel.config.js
└── README.md
```

## 🎯 Stack Technique

### Core
- **React Native** 0.73.0
- **Expo SDK** ~50.0.0
- **TypeScript** 5.3.0
- **Expo Router** ~3.4.0 (Navigation file-based)

### State Management
- **Zustand** ^4.4.0 (State global)
- **Expo SecureStore** (Stockage sécurisé JWT)

### UI/UX
- **React Native Reanimated** ~3.6.0 (Animations)
- **React Native Gesture Handler** ~2.14.0 (Gestures)
- **React Native Vector Icons** ^10.0.0 (Icons)
- **React Native SVG** 14.1.0 (Graphiques)

### Services
- **Axios** ^1.6.0 (HTTP Client)
- **Expo Notifications** ~0.27.0 (Push notifications)
- **Expo Image Picker** ~14.7.0 (Sélection d'images)
- **React Native PDF** 6.7.1 (Lecteur PDF)
- **React Native WebView** 13.6.0 (WebView)

## 🔐 Gestion JWT

### Architecture

```
┌──────────────┐
│   Login/     │
│  Register    │
└──────┬───────┘
       │
       ▼
┌──────────────┐      ┌──────────────┐
│  Access Token│─────▶│   API        │
│  (15 min)    │      │   Request    │
└──────────────┘      └──────────────┘
       ▲                       │
       │                       │ 401 Unauthorized
       │                       ▼
       │              ┌──────────────┐
       │              │   Refresh    │
       └──────────────│   Token      │
                      │  (30 jours)  │
                      └──────────────┘
```

### Flux d'authentification

#### 1. Login/Register
```typescript
// authStore.ts
login: async (email, password) => {
  const data = await apiService.login(email, password);
  
  // Stockage sécurisé
  await SecureStore.setItemAsync('accessToken', data.accessToken);
  await SecureStore.setItemAsync('refreshToken', data.refreshToken);
  
  // Mise à jour du state
  set({ user: data.user, isAuthenticated: true });
}
```

#### 2. Requêtes API avec refresh automatique
```typescript
// api.ts - Intercepteur Axios
request.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

response.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Tentative de refresh
      const refreshToken = await SecureStore.getItemAsync('refreshToken');
      const newTokens = await apiService.refreshToken(refreshToken);
      
      // Mise à jour des tokens
      await SecureStore.setItemAsync('accessToken', newTokens.accessToken);
      
      // Retry de la requête
      return apiService(originalRequest);
    }
  }
);
```

### Sécurité JWT

✅ **Mesures implémentées:**
- Stockage dans Expo SecureStore (chiffré)
- Refresh automatique transparent
- Déconnexion automatique si refresh échoue
- Intercepteurs Axios pour gestion automatique
- Pas de token dans AsyncStorage ou localStorage

## 🧭 Navigation

### Architecture de navigation

```
Root (Stack)
├── index.tsx (Splash/Redirect)
├── (auth) (Stack)
│   ├── login.tsx
│   └── register.tsx
└── (dashboard) (Bottom Tabs)
    ├── index.tsx (Dashboard)
    ├── courses/
    ├── quizzes/
    ├── chat/
    ├── notifications/
    ├── profile/
    └── settings/
```

### Navigation par groupes

**Groupes (auth) et (dashboard):**
- Permettent de regrouper les écrans
- Partage de layout commun
- Protection de routes (auth guard)

**Types de navigateurs:**
- **Stack**: Pour écrans linéaires (auth)
- **Bottom Tabs**: Pour navigation principale (dashboard)

## 🎨 Design System

### Couleurs

```typescript
export const Colors = {
  light: {
    primary: '#2563eb',      // Bleu principal
    secondary: '#64748b',    // Gris secondaire
    background: '#f8fafc',   // Fond
    surface: '#ffffff',      // Cartes
    text: '#1e293b',         // Texte principal
    textSecondary: '#64748b', // Texte secondaire
    border: '#e2e8f0',       // Bordures
    error: '#ef4444',        // Erreurs
    success: '#22c55e',      // Succès
    warning: '#f59e0b',      // Avertissements
  },
  dark: {
    // Version sombre
  }
};
```

### Typographie

- **H1**: 32px Bold
- **H2**: 24px SemiBold
- **H3**: 20px SemiBold
- **Body**: 16px Regular
- **Caption**: 14px Regular
- **Small**: 12px Regular

### Espacement

- **xs**: 4px
- **sm**: 8px
- **md**: 16px
- **lg**: 24px
- **xl**: 32px

## 📊 State Management

### Architecture Zustand

```typescript
// stores/authStore.ts
interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  
  login: (email, password) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  // État initial
  user: null,
  isLoading: true,
  isAuthenticated: false,
  
  // Actions
  login: async (email, password) => {
    // Logique de login
  },
  
  // ...
}));
```

### Stores prévus

1. **authStore**: Authentification, utilisateur
2. **courseStore**: Cours, PDF, progression
3. **quizStore**: Quiz, résultats, tentatives
4. **notificationStore**: Notifications push

## 🔌 Services

### Service API (api.ts)

```typescript
class ApiService {
  private client: AxiosInstance;
  
  constructor() {
    // Configuration Axios
    // Intercepteurs pour JWT
    // Refresh automatique
  }
  
  // Auth
  async login(email, password)
  async register(email, password, role)
  async refreshToken(refreshToken)
  async getMe()
  
  // Courses
  async getCourses()
  async getCourse(id)
  async uploadCoursePDF(data)
  
  // Quizzes
  async getQuizzes(courseId?)
  async submitQuiz(quizId, answers)
  async getQuizResults()
  
  // AI Chat
  async sendChatMessage(message, courseId?)
  async getChatHistory(courseId?)
  
  // Notifications
  async getNotifications()
  async markNotificationAsRead(id)
}
```

### Service Auth (auth.ts)

```typescript
class AuthService {
  async login(email, password)
  async register(email, password, role)
  async logout()
  async refreshTokens()
  async getCurrentUser()
  async isAuthenticated()
}
```

### Service Storage (storage.ts)

```typescript
class StorageService {
  // Stockage sécurisé (SecureStore)
  async setItem(key, value)
  async getItem(key)
  async removeItem(key)
  
  // Stockage local (AsyncStorage)
  async setPreference(key, value)
  async getPreference(key)
}
```

## 🎨 Écrans

### Authentification

#### Login
- Email + mot de passe
- Validation
- Lien vers register
- Gestion d'erreurs

#### Register
- Email + mot de passe + confirmation
- Sélection de rôle (student/teacher/admin)
- Validation
- Lien vers login

### Dashboard

- Vue d'ensemble
- Statistiques (cours suivis, quiz complétés)
- Accès rapide aux fonctionnalités
- Notifications récentes

### Cours

#### Liste des cours
- Affichage en liste/grille
- Recherche et filtres
- Progression par cours

#### Détail d'un cours
- Informations du cours
- Lecteur PDF intégré
- Description
- Quiz associés

### Quiz

#### Liste des quiz
- Par cours
- Statut (complété, en cours, non commencé)

#### Quiz interactif
- Questions une par une
- Timer
- Navigation entre questions
- Soumission

#### Résultats
- Score
- Détail des réponses
- Historique

### Chat IA

- Interface de chat moderne
- Messages utilisateur/assistant
- Suggestions de questions
- Historique des conversations
- Contexte par cours

### Notifications

- Liste des notifications
- Types: info, succès, avertissement, examen
- Marquage comme lu
- Actions rapides

### Profil

- Informations utilisateur
- Statistiques
- Déconnexion

### Paramètres

- Thème (clair/sombre)
- Notifications push
- Langue
- À propos

## 🔄 Intégration Backend

### API Gateway

Toutes les requêtes passent par le gateway:
```
Mobile App → API Gateway (4000) → Services
```

### Services consommés

| Service | Port | Fonctionnalités |
|---------|------|-----------------|
| Auth Service | 4001 | Login, Register, JWT |
| Course Service | 4003 | Cours, PDF |
| Quiz Service | 4002 | Quiz, Résultats |
| AI Service | 4004 | Chat IA |
| Notification Service | 4005 | Notifications |
| Admin Service | 4006 | Administration |

### Endpoints

#### Authentification
```
POST /auth/login
POST /auth/register
POST /auth/refresh
GET /auth/me
```

#### Cours
```
GET /courses
GET /courses/:id
POST /courses
POST /upload
```

#### Quiz
```
GET /quizzes
GET /quizzes/:id
POST /quizzes/:id/submit
GET /quizzes/results
```

#### Chat IA
```
POST /ai/chat
GET /ai/chat/history
```

#### Notifications
```
GET /notifications
PATCH /notifications/:id/read
PATCH /notifications/read-all
```

## 🧪 Tests

### Structure des tests

```
__tests__/
├── components/          # Tests composants
├── screens/             # Tests écrans
├── services/            # Tests services
├── stores/              # Tests stores
└── utils/               # Tests utilitaires
```

### Outils

- **Jest**: Tests unitaires
- **React Native Testing Library**: Tests composants
- **Detox**: Tests E2E (optionnel)

## 🚀 Déploiement

### Development
```bash
pnpm start          # Démarrer Expo
pnpm ios           # iOS simulator
pnpm android       # Android emulator
```

### Production

#### iOS
```bash
eas build --platform ios
eas submit --platform ios
```

#### Android
```bash
eas build --platform android
eas submit --platform android
```

## 📝 Configuration

### Variables d'environnement

```env
# .env
EXPO_PUBLIC_API_URL=http://localhost:4000
```

### Configuration Expo (app.json)

```json
{
  "expo": {
    "name": "EphraMed Academy",
    "slug": "ephramed-mobile",
    "version": "1.0.0",
    "plugins": [
      "expo-router",
      "expo-secure-store",
      "expo-notifications"
    ]
  }
}
```

## 🎯 Fonctionnalités implémentées

### ✅ Complété
- [x] Structure du projet Expo
- [x] Configuration TypeScript
- [x] Navigation avec Expo Router
- [x] Service API avec Axios
- [x] Gestion JWT avec refresh automatique
- [x] State Management avec Zustand
- [x] Design System (Colors, Typography)
- [x] Architecture propre et scalable
- [x] Documentation complète

### 🔄 À implémenter
- [ ] Écrans d'authentification (login, register)
- [ ] Dashboard
- [ ] Écrans des cours
- [ ] Écrans des quiz
- [ ] Chat IA
- [ ] Notifications
- [ ] Profil
- [ ] Paramètres
- [ ] Tests unitaires
- [ ] Tests E2E

## 📚 Documentation

- **README.md**: Guide d'installation et d'utilisation
- **MOBILE_ARCHITECTURE.md**: Architecture détaillée (ce fichier)
- **API.md**: Documentation des endpoints API

## 🤝 Contribution

Voir le README principal du projet.

**Dernière mise à jour**: 2026-02-07
**Version**: 1.0.0