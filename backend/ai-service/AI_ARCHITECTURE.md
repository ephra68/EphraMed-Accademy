# Architecture de l'Assistant Pédagogique IA

## 📚 Vue d'ensemble

Architecture complète de l'AI Service transformé en assistant pédagogique intelligent pour EphraMed Academy.

## 🎯 Objectifs pédagogiques

L'assistant IA vise à:
- **Accompagner** les étudiants dans leur apprentissage
- **Personnaliser** l'expérience éducative
- **Automatiser** la création de contenu pédagogique
- **Analyser** les performances et difficultés
- **Recommander** des parcours adaptés

## 🏗️ Architecture globale

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Applications                       │
│  (Web, Mobile, Admin Dashboard)                             │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│              API Gateway (Port 4000)                         │
│              /ai/* → AI Service                              │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                  AI Service (Port 4004)                      │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Express.js Application                   │  │
│  │  ┌─────────────────────────────────────────────────┐ │  │
│  │  │  Middleware Layer                               │  │  │
│  │  │  - Helmet (Security)                           │  │  │
│  │  │  - CORS                                        │  │  │
│  │  │  - JSON Parser (2mb limit)                     │  │  │
│  │  │  - Zod Validation                              │  │  │
│  │  └─────────────────────────────────────────────────┘ │  │
│  │                        │                              │  │
│  │  ┌─────────────────────▼──────────────────────────┐ │  │  │
│  │  │         Route Handlers                          │ │  │  │
│  │  │  /chat, /summarize, /explain, /flashcards      │ │  │  │
│  │  │  /exercises, /correct, /recommend, etc.        │ │  │  │
│  │  └─────────────────────┬──────────────────────────┘ │  │  │
│  │                        │                              │  │
│  │  ┌─────────────────────▼──────────────────────────┐ │  │  │
│  │  │         Prompt Builders                         │ │  │  │
│  │  │  - buildChatPrompt()                           │ │  │  │
│  │  │  - buildSummarizePrompt()                      │ │  │  │
│  │  │  - buildExplainChapterPrompt()                 │ │  │  │
│  │  │  - buildFlashcardsPrompt()                     │ │  │  │
│  │  │  - buildExercisesPrompt()                      │ │  │  │
│  │  │  - buildCorrectionPrompt()                     │ │  │  │
│  │  │  - buildRecommendationPrompt()                 │ │  │  │
│  │  │  - buildDifficultyDetectionPrompt()            │ │  │  │
│  │  │  - buildLearningPathPrompt()                   │ │  │  │
│  │  └─────────────────────┬──────────────────────────┘ │  │  │
│  │                        │                              │  │
│  │  ┌─────────────────────▼──────────────────────────┐ │  │  │
│  │  │         OpenAI Client                           │ │  │  │
│  │  │  - callOpenAI()                                │ │  │  │
│  │  │  - GPT-4o-mini                                 │ │  │  │
│  │  │  - Error handling                              │ │  │  │
│  │  └─────────────────────┬──────────────────────────┘ │  │  │
│  │                        │                              │  │
│  │  ┌─────────────────────▼──────────────────────────┐ │  │  │
│  │  │         Response Parser                         │ │  │  │
│  │  │  - JSON extraction                             │ │  │  │
│  │  │  - Validation                                  │ │  │  │
│  │  │  - Error handling                              │ │  │  │
│  │  └─────────────────────┬──────────────────────────┘ │  │  │
│  │                        │                              │  │
│  │  ┌─────────────────────▼──────────────────────────┐ │  │  │
│  │  │         Database (Prisma)                       │ │  │  │
│  │  │  - User queries                                │ │  │  │
│  │  │  - Course queries                              │ │  │  │
│  │  │  - Quiz results                                │ │  │  │
│  │  └─────────────────────────────────────────────────┘ │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    External Services                         │
│  - OpenAI API (GPT-4o-mini)                                 │
│  - Supabase Storage (PDFs)                                   │
│  - PostgreSQL (Prisma)                                       │
└─────────────────────────────────────────────────────────────┘
```

## 📦 Composants principaux

### 1. Route Handlers

Gèrent les requêtes HTTP et coordonnent le flux:

```typescript
// Exemple: Génération de flashcards
app.post("/flashcards", async (req, res, next) => {
  // 1. Validation Zod
  const parsed = generateFlashcardsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten() });

  try {
    // 2. Récupération contexte (DB)
    const course = await prisma.course.findUnique({...});

    // 3. Construction du prompt
    const prompt = buildFlashcardsPrompt(course.title, count, difficulty);

    // 4. Appel OpenAI
    const aiResponse = await callOpenAI(systemPrompt, prompt);

    // 5. Parsing de la réponse
    const flashcards = JSON.parse(extractJSON(aiResponse));

    // 6. Retour au client
    return res.json({ flashcards, courseId, model: "gpt-4o-mini" });
  } catch (error) {
    return next(error);
  }
});
```

### 2. Prompt Builders

Fonctions pures qui construisent les prompts pour GPT-4o-mini:

```typescript
function buildFlashcardsPrompt(
  courseTitle: string,
  count: number,
  difficulty: string
): string {
  return `Tu es un assistant pédagogique...
  
  Cours: "${courseTitle}"
  Nombre: ${count}
  Difficulté: ${difficulty}
  
  Instructions:
  - Crée des flashcards Q/R
  - ...
  
  Format JSON attendu: [...]
  
  Retourne UNIQUEMENT le tableau JSON.`;
}
```

**Caractéristiques:**
- **Purs**: Pas d'effets de bord
- **Testables**: Faciles à unit tester
- **Réutilisables**: Utilisés par plusieurs routes
- **Extensibles**: Facile d'ajouter de nouveaux prompts

### 3. OpenAI Client

Client HTTP pour l'API OpenAI:

```typescript
async function callOpenAI(
  systemPrompt: string,
  userPrompt: string,
  temperature: number = 0.7
): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      max_tokens: 2048,
      temperature
    })
  });

  if (!response.ok) {
    throw new Error("AI service unavailable");
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
```

**Fonctionnalités:**
- Gestion d'erreurs centralisée
- Configuration flexible (temperature, max_tokens)
- Support du mode simulation (sans API key)
- Logging des erreurs

### 4. Response Parser

Extrait et valide les réponses JSON de GPT-4o-mini:

```typescript
function extractJSON(aiResponse: string): string {
  // Extrait le JSON de la réponse (qui peut contenir du texte)
  const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("No JSON found");
  return jsonMatch[0];
}
```

## 🔄 Flux de données

### Flux standard

```
1. Client envoie une requête
   ↓
2. Express reçoit la requête
   ↓
3. Zod valide les données
   ↓
4. Route handler extrait les paramètres
   ↓
5. Prompt builder crée le prompt
   ↓
6. OpenAI client envoie la requête
   ↓
7. GPT-4o-mini traite et répond
   ↓
8. Response parser extrait le JSON
   ↓
9. Route handler formate la réponse
   ↓
10. Client reçoit la réponse
```

### Flux avec base de données

```
1. Client envoie une requête avec userId/courseId
   ↓
2. Validation Zod
   ↓
3. Récupération du contexte (Prisma)
   - User profile
   - Course content
   - Quiz results
   ↓
4. Construction du prompt avec contexte
   ↓
5. Appel à OpenAI
   ↓
6. Parsing de la réponse
   ↓
7. (Optionnel) Sauvegarde en DB
   ↓
8. Retour au client
```

## 🎨 Patterns architecturaux

### 1. Separation of Concerns

```
Routes (HTTP) → Handlers (Logic) → Services (Business) → Clients (External)
```

### 2. Pure Functions

Les prompt builders sont des fonctions pures:
- Entrées: paramètres
- Sorties: string (prompt)
- Pas d'effets de bord
- Faciles à tester

### 3. Error Handling

```typescript
try {
  // Logic
} catch (error) {
  // Log
  console.error(error);
  // Generic error message
  return res.status(500).json({ message: "Internal server error" });
}
```

### 4. Validation First

Toutes les entrées sont validées avant traitement:
```typescript
const parsed = schema.safeParse(req.body);
if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten() });
```

## 🔌 Intégration avec les autres services

### Course Service (4003)

```typescript
// Récupérer un cours pour le contexte
const course = await prisma.course.findUnique({
  where: { id: courseId },
  select: { title: true, description: true }
});
```

### Quiz Service (4002)

```typescript
// Récupérer les résultats pour détection de difficultés
const quizResults = await prisma.quizResult.findMany({
  where: { userId },
  include: { quiz: { select: { title: true } } }
});
```

### Auth Service (4001)

```typescript
// Récupérer le profil utilisateur
const user = await prisma.user.findUnique({
  where: { id: userId },
  select: { id: true, email: true, role: true }
});
```

## 📊 Extensibilité

### Ajouter une nouvelle fonctionnalité

1. **Créer le schéma Zod:**
```typescript
const newFeatureSchema = z.object({
  param1: z.string(),
  param2: z.number()
});
```

2. **Créer le prompt builder:**
```typescript
function buildNewFeaturePrompt(param1: string, param2: number): string {
  return `Tu es un assistant...`;
}
```

3. **Créer la route:**
```typescript
app.post("/new-feature", async (req, res, next) => {
  const parsed = newFeatureSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten() });

  try {
    const { param1, param2 } = parsed.data;
    const prompt = buildNewFeaturePrompt(param1, param2);
    const result = await callOpenAI(systemPrompt, prompt);
    return res.json({ result });
  } catch (error) {
    return next(error);
  }
});
```

### Ajouter un nouveau modèle IA

```typescript
async function callClaude(systemPrompt: string, userPrompt: string): Promise<string> {
  // Implémentation pour Claude
}

async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
  // Implémentation pour Gemini
}

// Factory pattern
async function callAI(model: string, systemPrompt: string, userPrompt: string): Promise<string> {
  switch (model) {
    case "gpt-4o-mini":
      return callOpenAI(systemPrompt, userPrompt);
    case "claude":
      return callClaude(systemPrompt, userPrompt);
    case "gemini":
      return callGemini(systemPrompt, userPrompt);
    default:
      throw new Error("Unknown model");
  }
}
```

## 🧪 Tests

### Tests unitaires des prompt builders

```typescript
describe("buildFlashcardsPrompt", () => {
  it("should generate correct prompt", () => {
    const prompt = buildFlashcardsPrompt("Anatomie", 10, "medium");
    expect(prompt).toContain("Anatomie");
    expect(prompt).toContain("10");
    expect(prompt).toContain("medium");
  });
});
```

### Tests d'intégration

```typescript
describe("POST /flashcards", () => {
  it("should generate flashcards", async () => {
    const response = await request(app)
      .post("/flashcards")
      .send({ courseId: "123", count: 5 });
    
    expect(response.status).toBe(200);
    expect(response.body.flashcards).toHaveLength(5);
  });
});
```

## 🚀 Performance

### Optimisations

1. **Cache Redis** (futur):
```typescript
const cached = await redis.get(`flashcards:${courseId}:${count}`);
if (cached) return JSON.parse(cached);
```

2. **Rate limiting**:
```typescript
const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // 100 requêtes par IP
});
app.use("/ai", rateLimiter);
```

3. **Queue de jobs** (futur):
```typescript
// Pour les requêtes longues
const job = await queue.add("generate-flashcards", { courseId, count });
return res.json({ jobId: job.id });
```

## 📈 Monitoring

### Métriques

- **Temps de réponse** par endpoint
- **Taux d'erreur** OpenAI
- **Coûts** (tokens utilisés)
- **Utilisation** par fonctionnalité

### Logs

```typescript
logger.info("AI request", {
  endpoint: "/flashcards",
  courseId,
  userId,
  tokensUsed: data.usage.total_tokens,
  responseTime: Date.now() - startTime
});
```

## 🔒 Sécurité

### Validation

- Zod schemas stricts
- Limitation de taille (2mb)
- Sanitization des inputs

### Rate Limiting

- Par IP
- Par utilisateur
- Par endpoint

### Coûts

- Monitoring des tokens
- Alertes si dépassement
- Quotas par utilisateur

## 🎯 Évolutions futures

### Court terme
- [ ] Cache Redis pour réponses fréquentes
- [ ] Historique des conversations
- [ ] Support de fichiers PDF (extraction texte)
- [ ] Rate limiting par utilisateur

### Moyen terme
- [ ] Fine-tuning de GPT-4o-mini
- [ ] Embeddings pour recherche sémantique
- [ ] Analytics d'apprentissage
- [ ] Recommandations collaboratives

### Long terme
- [ ] Support multi-modèle (Claude, Gemini)
- [ ] Génération d'images médicales
- [ ] Simulation de cas cliniques
- [ ] Tutorat adaptatif IA

## 📝 Notes d'implémentation

### Modèle IA

- **GPT-4o-mini**: Optimisé pour le coût et la vitesse
- **Temperature**: 0.5-0.8 selon le cas d'usage
- **Max tokens**: 2048 pour contrôler les coûts
- **Langue**: Français (peut être étendu)

### Prompt Engineering

- **System prompts**: Rôles clairs et contexte
- **Instructions structurées**: Listes, étapes
- **Exemples few-shot**: Pour améliorer la qualité
- **JSON mode**: Instructions explicites pour JSON valide

### Gestion des erreurs

- **Mode simulation**: Sans API key
- **Fallbacks**: Réponses par défaut
- **Logging**: Erreurs OpenAI détaillées
- **Messages génériques**: Pour l'utilisateur final

## 🤝 Contribution

Voir le README principal du projet.

**Dernière mise à jour**: 2026-02-07
**Version**: 2.0.0