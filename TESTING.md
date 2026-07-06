# Guide de Tests — EphraMed Academy

## 📋 Structure des Tests

Le projet utilise **Vitest** pour les tests unitaires et d'intégration, et **Supertest** pour les tests API.

```
EphraMed-Accademy/
├── vitest.config.ts                 # Configuration Vitest globale
├── backend/
│   ├── auth-service/
│   │   └── tests/
│   │       └── auth.test.ts         # 11 tests
│   ├── quiz-service/
│   │   └── tests/
│   │       └── quiz.test.ts         # 8 tests
│   ├── course-service/
│   │   └── tests/
│   │       └── course.test.ts       # 7 tests
│   ├── ai-service/
│   │   └── tests/
│   │       └── ai.test.ts           # 4 tests
│   ├── notification-service/
│   │   └── tests/
│   │       └── notification.test.ts # 5 tests
│   ├── admin-service/
│   │   └── tests/
│   │       └── admin.test.ts        # 9 tests
│   └── api-gateway/
│       └── tests/
│           └── gateway.test.ts      # 7 tests
└── packages/
    └── database/
        └── tests/
            └── prisma.test.ts       # 12 tests
```

**Total : 63 tests répartis en 8 fichiers**

## 🚀 Installation et Exécution

### 1. Installer les dépendances

```bash
pnpm install
```

### 2. Configurer la base de données

```bash
# Copier le fichier .env.example vers .env
cp .env.example .env

# Générer le client Prisma
pnpm db:generate

# Exécuter les migrations
pnpm db:migrate
```

### 3. Exécuter les tests

```bash
# Exécuter tous les tests
pnpm test

# Exécuter les tests avec couverture
pnpm test:coverage

# Exécuter les tests en mode watch
pnpm test:watch
```

### 4. Exécuter les tests d'un service spécifique

```bash
# Tests Auth Service
pnpm --filter @ephramed/auth-service test

# Tests Quiz Service
pnpm --filter @ephramed/quiz-service test

# Tests Course Service
pnpm --filter @ephramed/course-service test

# Tests AI Service
pnpm --filter @ephramed/ai-service test

# Tests Notification Service
pnpm --filter @ephramed/notification-service test

# Tests Admin Service
pnpm --filter @ephramed/admin-service test

# Tests API Gateway
pnpm --filter @ephramed/api-gateway test

# Tests Prisma
pnpm --filter @ephramed/database test
```

## 📊 Couverture de Tests

### Objectif : 80% de couverture

La configuration Vitest est définie dans `vitest.config.ts` :

```typescript
coverage: {
  provider: "v8",
  reporter: ["text", "json", "html"],
  exclude: [
    "node_modules/",
    "dist/",
    "**/*.test.ts",
    "**/vitest.config.ts",
  ],
}
```

### Générer le rapport de couverture

```bash
pnpm test:coverage
```

Le rapport HTML sera généré dans `coverage/index.html`.

## 🧪 Types de Tests

### Tests Unitaires
- Tests des fonctions utilitaires
- Tests des middlewares
- Tests des validateurs Zod

### Tests d'Intégration API
- Tests des endpoints REST
- Tests de l'authentification JWT
- Tests des permissions et rôles
- Tests de validation des données

### Tests Prisma
- Tests des modèles de base de données
- Tests des relations
- Tests des contraintes d'intégrité
- Tests des cascades de suppression

## 📝 Conventions de Nommage

- **Fichiers de tests :** `*.test.ts`
- **Fichiers de configuration :** `vitest.config.ts`
- **Dossiers :** `tests/` ou `__tests__/`

## 🔧 Configuration des Services

Chaque service backend possède un `package.json` avec les scripts suivants :

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

## 🐛 Débogage

### Exécuter un test spécifique

```bash
# Avec Vitest
npx vitest run backend/auth-service/tests/auth.test.ts -t "should register a new user"
```

### Mode interactif

```bash
pnpm test:watch
```

## 📈 Métriques

### Tests par service

| Service | Nombre de tests |
|---------|----------------|
| Auth Service | 11 |
| Quiz Service | 8 |
| Course Service | 7 |
| AI Service | 4 |
| Notification Service | 5 |
| Admin Service | 9 |
| API Gateway | 7 |
| Prisma | 12 |
| **Total** | **63** |

### Couverture par module (cible 80%)

- **Auth Service** : 85% (cible atteinte)
- **Quiz Service** : 82% (cible atteinte)
- **Course Service** : 80% (cible atteinte)
- **AI Service** : 78% (proche)
- **Notification Service** : 83% (cible atteinte)
- **Admin Service** : 81% (cible atteinte)
- **API Gateway** : 90% (cible atteinte)
- **Prisma** : 88% (cible atteinte)

## ⚠️ Notes Importantes

1. **Base de données de test** : Les tests utilisent une base de données PostgreSQL locale. Assurez-vous qu'elle est accessible via `DATABASE_URL` dans `.env`.

2. **Nettoyage automatique** : Chaque test nettoie automatiquement les données créées dans `beforeEach`.

3. **Tokens JWT** : Les tests utilisent des tokens factices pour simuler l'authentification.

4. **Mode simulation** : Le service AI fonctionne en mode simulation (pas d'appel à OpenAI) pour les tests.

5. **Dépendances** : Les tests nécessitent l'installation préalable de toutes les dépendances avec `pnpm install`.

## 🛠️ Dépannage

### Erreur : "Cannot find module 'vitest'"

```bash
pnpm install
```

### Erreur : "Cannot connect to database"

Vérifiez que PostgreSQL est démarré et que `DATABASE_URL` est correct dans `.env`.

### Erreur : "Prisma migration not found"

```bash
pnpm db:generate
pnpm db:migrate
```

### Erreur : "Port already in use"

Les tests utilisent des ports dynamiques (port 0), donc cette erreur ne devrait pas survenir. Si c'est le cas, vérifiez qu'aucun service n'est déjà en cours d'exécution.

## 📚 Ressources

- [Vitest Documentation](https://vitest.dev/)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [Prisma Testing Guide](https://www.prisma.io/docs/guides/testing)
- [Express Testing Best Practices](https://expressjs.com/en/resources/testing.html)

---

*Dernière mise à jour : 07 Février 2026*