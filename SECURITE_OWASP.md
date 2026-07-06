# Améliorations de Sécurité - EphraMed-Academy

## Vue d'ensemble

Ce document détaille les améliorations de sécurité implémentées sur le backend EphraMed-Academy pour se conformer aux exigences OWASP Top 10.

## Table des matières

1. [Audit Logs](#audit-logs)
2. [CSRF Protection](#csrf-protection)
3. [XSS Protection](#xss-protection)
4. [Validation des permissions (RBAC)](#validation-des-permissions)
5. [Rate Limiting](#rate-limiting)
6. [Rotation des tokens](#rotation-des-tokens)
7. [Refresh Token sécurisé](#refresh-token-sécurisé)
8. [Validation des uploads](#validation-des-uploads)
9. [Journalisation des erreurs](#journalisation-des-erreurs)
10. [OWASP Top 10 Compliance](#owasp-top-10-compliance)

---

## Audit Logs

### Description
Système complet de journalisation des actions utilisateurs pour tracer toutes les opérations critiques.

### Implémentation
- **Fichier**: `packages/security/src/audit.ts`
- **Modèle Prisma**: `AuditLog` dans `packages/database/prisma/schema.prisma`

### Fonctionnalités
- Enregistrement automatique de toutes les actions critiques (login, register, modifications)
- Capture des métadonnées: IP, User-Agent, méthode HTTP, URL
- Stockage des anciennes et nouvelles valeurs pour les modifications
- Interface de requête avec filtres (utilisateur, action, ressource, date)

### Utilisation
```typescript
import { createAuditLog } from "@ephramed/security";

await createAuditLog({
  userId: user.id,
  action: "LOGIN_SUCCESS",
  resource: "user",
  resourceId: user.id,
  ipAddress: request.ip,
  userAgent: request.get("user-agent"),
  method: request.method,
  url: request.url,
  statusCode: 200,
  success: true
});
```

### Bénéfices OWASP
- **A09:2021 – Security Logging and Monitoring Failures**: Détection et réponse aux incidents améliorées

---

## CSRF Protection

### Description
Protection contre les attaques Cross-Site Request Forgery.

### Implémentation
- **Fichier**: `packages/security/src/csrf.ts`
- **Package**: `csurf`

### Fonctionnalités
- Validation des tokens CSRF pour toutes les requêtes non-GET
- Exclusion automatique des routes API avec authentification Bearer
- Logging des tentatives échouées

### Utilisation
```typescript
import { csrfMiddleware } from "@ephramed/security";

// Dans l'application Express
app.use(csrfMiddleware);

// Le token CSRF est automatiquement injecté dans les réponses
```

### Bénéfices OWASP
- **A01:2021 – Broken Access Control**: Prévention des actions non autorisées via CSRF

---

## XSS Protection

### Description
Protection contre les attaques Cross-Site Scripting (XSS) par sanitization des entrées.

### Implémentation
- **Fichier**: `packages/security/src/xss.ts`
- **Package**: `sanitize-html`

### Fonctionnalités
- Sanitization automatique de tous les champs de requête (body, query)
- Liste blanche de tags HTML autorisés
- Suppression des attributs dangereux (onclick, onerror, etc.)
- Protection contre les injections de scripts

### Configuration
```typescript
const sanitizeOptions = {
  allowedTags: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li'],
  allowedAttributes: {
    'a': ['href', 'title', 'target']
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowVulnerableTags: false,
  enforceHtmlEntities: true
};
```

### Utilisation
```typescript
import { xssProtection, sanitizeInput } from "@ephramed/security";

// Middleware automatique
app.use(xssProtection);

// Sanitization manuelle
const safeInput = sanitizeInput(userInput);
```

### Bénéfices OWASP
- **A03:2021 – Injection**: Prévention des injections XSS

---

## Validation des permissions (RBAC)

### Description
Système de contrôle d'accès basé sur les rôles (Role-Based Access Control).

### Implémentation
- **Fichier**: `packages/security/src/permissions.ts`

### Rôles disponibles
- `student`: Accès en lecture aux cours et quizzes
- `teacher`: Création et modification de cours/quizzes
- `admin`: Accès complet à toutes les ressources

### Permissions définies
```typescript
export const PERMISSIONS = {
  CREATE_COURSE: ["teacher", "admin"],
  UPDATE_COURSE: ["teacher", "admin"],
  DELETE_COURSE: ["admin"],
  VIEW_COURSE: ["student", "teacher", "admin"],
  CREATE_QUIZ: ["teacher", "admin"],
  // ... etc
};
```

### Utilisation
```typescript
import { requirePermission, requireRole, checkResourceOwnership } from "@ephramed/security";

// Protection par permission
app.post("/courses", requirePermission(PERMISSIONS.CREATE_COURSE), createCourse);

// Protection par rôle
app.delete("/users/:id", requireRole(["admin"]), deleteUser);

// Vérification de propriété
app.put("/courses/:id", checkResourceOwnership("createdById"), updateCourse);
```

### Bénéfices OWASP
- **A01:2021 – Broken Access Control**: Garantie que les utilisateurs ne peuvent accéder qu'aux ressources autorisées

---

## Rate Limiting

### Description
Protection contre les attaques par déni de service (DoS) et brute-force.

### Implémentation
- **Fichier**: `packages/security/src/rateLimiter.ts`
- **Package**: `express-rate-limit`

### Limites configurées
1. **General Limiter**: 120 requêtes/minute par IP
2. **Auth Limiter**: 10 tentatives/15 minutes par IP (login/register/refresh)
3. **User Limiter**: 60 requêtes/minute par utilisateur authentifié

### Utilisation
```typescript
import { generalLimiter, authLimiter, userRateLimiter } from "@ephramed/security";

// Protection globale
app.use(generalLimiter);

// Protection des endpoints d'authentification
app.use("/auth/login", authLimiter);
app.use("/auth/register", authLimiter);

// Protection par utilisateur
app.use("/api/protected", userRateLimiter);
```

### Bénéfices OWASP
- **A04:2021 – Insecure Design**: Prévention des attaques par force brute et DoS

---

## Rotation des tokens

### Description
Système de rotation automatique des refresh tokens pour améliorer la sécurité.

### Implémentation
- **Fichier**: `backend/auth-service/src/security.ts`
- **Fonction**: `invalidateUserRefreshTokens()`

### Fonctionnalités
- Invalidation automatique de tous les refresh tokens précédents lors de la création d'un nouveau token
- Prévention du vol de tokens (si un token est volé, il ne peut être utilisé qu'une fois)
- Les tokens sont invalidés côté serveur (champ `revokedAt`)

### Utilisation
```typescript
import { invalidateUserRefreshTokens } from "./security.js";

// Avant de créer un nouveau token pair
await invalidateUserRefreshTokens(userId);
const tokens = await createTokenPair(user);
```

### Bénéfices OWASP
- **A07:2021 – Identification and Authentication Failures**: Réduction de la fenêtre d'opportunité en cas de vol de token

---

## Refresh Token sécurisé

### Description
Implémentation sécurisée des refresh tokens avec stockage hashé.

### Implémentation
- **Fichier**: `backend/auth-service/src/security.ts`

### Mesures de sécurité
1. **Génération**: 64 bytes aléatoires (cryptographiquement sécurisé)
2. **Hachage**: SHA-256 avec secret serveur (jamais stocké en clair)
3. **Expiration**: 30 jours
4. **Révocation**: Support de révocation explicite
5. **Rotation**: Invalidation automatique des anciens tokens

### Stockage en base
```prisma
model RefreshToken {
  tokenHash String    @unique  // Hash SHA-256
  userId    String
  expiresAt DateTime
  revokedAt DateTime?  // Pour révocation
}
```

### Bénéfices OWASP
- **A07:2021 – Identification and Authentication Failures**: Authentification sécurisée et durable

---

## Validation des uploads

### Description
Validation complète des fichiers uploadés pour prévenir les attaques.

### Implémentation
- **Fichier**: `packages/security/src/uploadValidator.ts`

### Vérifications effectuées
1. **Taille maximale**: Configurable (défaut 10MB pour PDFs)
2. **Type MIME**: Vérification stricte du Content-Type
3. **Extension**: Validation de l'extension de fichier
4. **Sanitization**: Nettoyage du nom de fichier (suppression caractères dangereux)
5. **Format Base64**: Validation des Data URIs pour uploads JSON

### Configuration
```typescript
export const DEFAULT_PDF_OPTIONS = {
  maxSizeMB: 10,
  allowedMimeTypes: ["application/pdf"],
  allowedExtensions: [".pdf"],
  scanForMalware: true
};
```

### Utilisation
```typescript
import { uploadValidationMiddleware, DEFAULT_PDF_OPTIONS } from "@ephramed/security";

app.post("/upload", uploadValidationMiddleware(DEFAULT_PDF_OPTIONS), handleUpload);
```

### Bénéfices OWASP
- **A05:2021 – Security Misconfiguration**: Prévention de l'upload de fichiers malveillants

---

## Journalisation des erreurs

### Description
Système de logging centralisé avec Winston pour toutes les erreurs et événements de sécurité.

### Implémentation
- **Fichier**: `packages/security/src/logger.ts`
- **Package**: `winston`, `winston-daily-rotate-file`

### Fonctionnalités
- **Logs rotatifs**: Archivage automatique (14 jours)
- **Niveaux**: error, warn, info, debug
- **Contexte**: Enrichissement avec userId, IP, User-Agent, etc.
- **Sorties**: Console + fichiers (error.log, combined.log)
- **Format JSON**: Pour ingestion par outils de monitoring

### Configuration
```typescript
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new DailyRotateFile({ filename: 'logs/error-%DATE%.log', level: 'error' }),
    new DailyRotateFile({ filename: 'logs/combined-%DATE%.log' })
  ]
});
```

### Utilisation
```typescript
import { logger } from "@ephramed/security";

// Log d'information
logger.info("User logged in", { userId: user.id, ip: request.ip });

// Log d'erreur
logger.logError(error, { userId: user.id, action: "LOGIN" });

// Log de sécurité
logger.logSecurity("Rate limit exceeded", { ip: request.ip, url: request.url });
```

### Bénéfices OWASP
- **A09:2021 – Security Logging and Monitoring Failures**: Surveillance et détection d'incidents

---

## OWASP Top 10 Compliance

### Résumé des protections

| ID OWASP | Catégorie | Protection implémentée |
|----------|-----------|------------------------|
| A01:2021 | Broken Access Control | RBAC, permissions, resource ownership checks |
| A02:2021 | Cryptographic Failures | bcrypt/scrypt pour passwords, SHA-256 pour tokens, HTTPS enforcement via Helmet |
| A03:2021 | Injection | XSS sanitization, Zod validation, Prisma ORM (pas de SQL injection) |
| A04:2021 | Insecure Design | Rate limiting, upload validation, token rotation |
| A05:2021 | Security Misconfiguration | Helmet headers, CORS configuré, validation stricte |
| A06:2021 | Vulnerable Components | Dépendances à jour, types strictes, skipLibCheck |
| A07:2021 | Identification and Authentication Failures | Refresh tokens sécurisés, rotation, expiration, rate limiting auth |
| A08:2021 | Software and Data Integrity Failures | Audit logs, validation des uploads, sanitization |
| A09:2021 | Security Logging and Monitoring Failures | Winston logger, audit logs, rotation des logs |
| A10:2021 | Server-Side Request Forgery | Validation des URLs, whitelist de schémas autorisés |

### Mesures supplémentaires

1. **Helmet.js**: Headers de sécurité HTTP (CSP, HSTS, X-Frame-Options, etc.)
2. **CORS**: Configuration stricte des origines autorisées
3. **Zod**: Validation de toutes les entrées utilisateur
4. **Prisma**: ORM avec protection contre SQL injection
5. **JWT**: Tokens avec expiration courte (15 min) + refresh tokens
6. **Passwords**: Hachage avec scrypt (salt 16 bytes, key 64 bytes)

---

## Installation et configuration

### 1. Ajouter le package security

```bash
cd EphraMed-Accademy
pnpm install
```

### 2. Générer la migration Prisma

```bash
cd packages/database
pnpm prisma migrate dev --name add-audit-log
```

### 3. Configurer les variables d'environnement

```env
# .env
JWT_ACCESS_SECRET=your-super-secret-access-key-min-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars
LOG_LEVEL=info
```

### 4. Mettre à jour les services

Chaque service backend doit maintenant:
- Importer les middlewares de sécurité depuis `@ephramed/security`
- Ajouter le rate limiting sur les endpoints sensibles
- Ajouter des audit logs sur les actions critiques
- Utiliser les validateurs d'upload pour les endpoints de upload

---

## Tests

### Tests unitaires
```bash
# Tester le package security
cd packages/security
pnpm test

# Tester chaque service
cd backend/auth-service
pnpm test
```

### Tests d'intégration
1. Tester les limitations de taux (rate limiting)
2. Tester la rotation des tokens
3. Tester la validation des uploads
4. Vérifier les logs d'audit

---

## Maintenance

### Surveillance
- Vérifier les logs d'erreur quotidiennement
- Monitorer les tentatives de rate limiting
- Auditer les logs d'audit régulièrement

### Mises à jour
- Maintenir les dépendances à jour (npm audit)
- Réviser les permissions RBAC régulièrement
- Roter les secrets JWT périodiquement

---

## Contact

Pour toute question sur la sécurité, contacter l'équipe de développement.

**Dernière mise à jour**: 2026-02-07
**Version**: 1.0.0