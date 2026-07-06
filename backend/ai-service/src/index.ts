import cors from "cors";
import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "@ephramed/database";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.AI_SERVICE_PORT, 4004);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("ai-service"));
});

// ============================================================================
// SCHEMAS
// ============================================================================

const chatSchema = z.object({
  message: z.string().min(1),
  context: z.object({
    courseId: z.string().optional(),
    quizId: z.string().optional(),
    userId: z.string().optional()
  }).optional()
});

const summarizeSchema = z.object({
  courseId: z.string().min(1),
  pdfPath: z.string().optional(),
  maxLength: z.number().int().min(100).max(2000).default(500)
});

const explainChapterSchema = z.object({
  courseId: z.string().min(1),
  chapter: z.string().min(1),
  detailLevel: z.enum(["basic", "intermediate", "advanced"]).default("intermediate")
});

const generateFlashcardsSchema = z.object({
  courseId: z.string().min(1),
  count: z.number().int().min(3).max(20).default(10),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium")
});

const generateExercisesSchema = z.object({
  courseId: z.string().min(1),
  exerciseType: z.enum(["qcm", "open", "mixed"]).default("mixed"),
  count: z.number().int().min(2).max(10).default(5),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium")
});

const correctAnswerSchema = z.object({
  questionId: z.string().min(1),
  userAnswer: z.string().min(1),
  correctAnswer: z.string().min(1),
  context: z.string().optional()
});

const recommendCoursesSchema = z.object({
  userId: z.string().min(1),
  limit: z.number().int().min(1).max(10).default(5)
});

const detectDifficultiesSchema = z.object({
  userId: z.string().min(1),
  courseId: z.string().optional()
});

const generateLearningPathSchema = z.object({
  userId: z.string().min(1),
  goal: z.string().min(10),
  duration: z.number().int().min(7).max(90).default(30)
});

// ============================================================================
// OPENAI CLIENT
// ============================================================================

async function callOpenAI(systemPrompt: string, userPrompt: string, temperature: number = 0.7): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not configured");
  }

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
    const errorBody = await response.text();
    console.error("OpenAI API error:", response.status, errorBody);
    throw new Error("AI service unavailable");
  }

  const data = await response.json() as { choices: Array<{ message: { content: string } }> };
  return data.choices?.[0]?.message?.content ?? "Désolé, je n'ai pas pu générer une réponse.";
}

// ============================================================================
// PROMPT BUILDERS
// ============================================================================

function buildChatPrompt(message: string, context?: { courseId?: string; quizId?: string; userId?: string }): string {
  let prompt = `Tu es un assistant pédagogique médical francophone expert. Tu aides les étudiants en médecine à comprendre et apprendre efficacement.\n\n`;
  prompt += `Question de l'utilisateur: ${message}\n\n`;

  if (context?.courseId) {
    prompt += `Contexte: L'utilisateur consulte le cours avec l'ID ${context.courseId}.\n`;
  }
  if (context?.quizId) {
    prompt += `Contexte: L'utilisateur travaille sur le QCM avec l'ID ${context.quizId}.\n`;
  }

  prompt += `\nInstructions:
- Réponds de manière claire et pédagogique
- Utilise des exemples concrets si possible
- Structure ta réponse avec des titres et listes
- Reste dans le domaine médical
- Si tu ne sais pas, dis-le honnêtement

Réponse (en français):`;
  
  return prompt;
}

function buildSummarizePrompt(courseTitle: string, content: string, maxLength: number): string {
  return `Tu es un assistant pédagogique spécialisé dans la création de résumés médicaux.

Titre du cours: "${courseTitle}"

Contenu à résumer:
${content}

Instructions:
- Crée un résumé structuré et concis (maximum ${maxLength} mots)
- Mets en évidence les points clés et concepts importants
- Utilise des listes à puces pour les points essentiels
- Conserve la terminologie médicale appropriée
- Structure avec des titres et sous-titres

Résumé:`;
}

function buildExplainChapterPrompt(chapter: string, detailLevel: string): string {
  const detailInstructions = {
    basic: "Explication simple et accessible, comme pour un débutant",
    intermediate: "Explication détaillée avec des exemples cliniques",
    advanced: "Explication approfondie avec mécanismes pathologiques et références"
  };

  return `Tu es un professeur de médecine expert. Explique le chapitre suivant de manière pédagogique.

Chapitre: "${chapter}"

Niveau de détail: ${detailInstructions[detailLevel as keyof typeof detailInstructions]}

Instructions:
- Structure l'explication avec une introduction, développement et conclusion
- Utilise des analogies pour faciliter la compréhension
- Inclus des exemples cliniques si pertinent
- Mets en évidence les points essentiels à retenir
- Utilise la terminologie médicale appropriée

Explication détaillée:`;
}

function buildFlashcardsPrompt(courseTitle: string, count: number, difficulty: string): string {
  return `Tu es un assistant pédagogique qui crée des flashcards pour l'apprentissage médical.

Cours: "${courseTitle}"
Nombre de flashcards: ${count}
Difficulté: ${difficulty}

Instructions:
- Crée des flashcards au format Q/R (Question/Réponse)
- Les questions doivent être claires et précises
- Les réponses doivent être concises mais complètes
- Mélange différents types de questions (définitions, mécanismes, symptômes, traitements)
- Adapte la difficulté selon le niveau demandé

Format JSON attendu:
[
  {
    "question": "Question ici",
    "answer": "Réponse ici",
    "category": "catégorie (ex: anatomie, physiologie, pathologie)"
  }
]

Retourne UNIQUEMENT le tableau JSON, sans texte supplémentaire.`;
}

function buildExercisesPrompt(courseTitle: string, exerciseType: string, count: number, difficulty: string): string {
  const typeInstructions = {
    qcm: "Questions à choix multiples (QCM) avec 4 options",
    open: "Questions ouvertes nécessitant une réponse rédigée",
    mixed: "Mélange de QCM et questions ouvertes"
  };

  return `Tu es un professeur de médecine qui crée des exercices pédagogiques.

Cours: "${courseTitle}"
Type d'exercices: ${typeInstructions[exerciseType as keyof typeof typeInstructions]}
Nombre d'exercices: ${count}
Difficulté: ${difficulty}

Instructions pour QCM:
- 4 choix possibles (A, B, C, D)
- Une seule bonne réponse
- Inclus une explication pour chaque question

Instructions pour questions ouvertes:
- Questions qui nécessitent une analyse ou une réflexion
- Fournis une réponse modèle détaillée

Format JSON attendu:
[
  {
    "type": "qcm" ou "open",
    "question": "Question ici",
    "choices": ["A", "B", "C", "D"] (seulement pour QCM),
    "correctAnswer": "Réponse correcte",
    "explanation": "Explication détaillée",
    "points": 1
  }
]

Retourne UNIQUEMENT le tableau JSON, sans texte supplémentaire.`;
}

function buildCorrectionPrompt(question: string, userAnswer: string, correctAnswer: string, context?: string): string {
  return `Tu es un correcteur pédagogique médical bienveillant mais précis.

Question: ${question}
${context ? `Contexte: ${context}\n` : ''}
Réponse de l'étudiant: ${userAnswer}
Réponse correcte: ${correctAnswer}

Instructions:
- Évalue la réponse de l'étudiant de manière constructive
- Indique si la réponse est correcte, partiellement correcte ou incorrecte
- Explique pourquoi la réponse est correcte ou incorrecte
- Souligne les points importants manqués ou bien compris
- Donne des conseils pour améliorer
- Sois encourageant mais précis

Correction détaillée:`;
}

function buildRecommendationPrompt(userProfile: any, availableCourses: any[]): string {
  const coursesList = availableCourses.map(c => 
    `- ${c.title}: ${c.description} (Niveau: ${c.level || 'Non spécifié'})`
  ).join('\n');

  return `Tu es un conseiller pédagogique médical personnalisé.

Profil de l'étudiant:
- ID: ${userProfile.id}
- Email: ${userProfile.email}
- Rôle: ${userProfile.role}

Cours disponibles:
${coursesList}

Instructions:
- Recommande 3 à 5 cours adaptés au profil de l'étudiant
- Justifie chaque recommandation
- Prends en compte le niveau et les intérêts potentiels
- Suggère un ordre de progression logique
- Explique comment chaque cours peut aider l'étudiant

Recommandations (format JSON):
{
  "recommendations": [
    {
      "courseId": "id",
      "title": "titre",
      "reason": "raison de la recommandation",
      "priority": 1-5,
      "estimatedDuration": "durée estimée"
    }
  ],
  "generalAdvice": "Conseil général pour l'étudiant"
}

Retourne UNIQUEMENT le JSON, sans texte supplémentaire.`;
}

function buildDifficultyDetectionPrompt(userPerformance: any): string {
  return `Tu es un analyste pédagogique qui détecte les difficultés d'apprentissage.

Performance de l'étudiant:
${JSON.stringify(userPerformance, null, 2)}

Instructions:
- Identifie les concepts ou sujets où l'étudiant éprouve des difficultés
- Analyse les patterns d'erreurs
- Catégorise les difficultés (conceptuelles, mémorisation, application)
- Suggère des ressources ou méthodes pour surmonter ces difficultés
- Sois constructif et encourageant

Format JSON attendu:
{
  "difficulties": [
    {
      "topic": "Sujet difficile",
      "severity": "low/medium/high",
      "type": "conceptual/memorization/application",
      "suggestions": ["Suggestion 1", "Suggestion 2"]
    }
  ],
  "overallAssessment": "Évaluation générale",
  "recommendations": ["Recommandation 1", "Recommandation 2"]
}

Retourne UNIQUEMENT le JSON, sans texte supplémentaire.`;
}

function buildLearningPathPrompt(userProfile: any, goal: string, duration: number): string {
  return `Tu es un architecte pédagogique qui crée des parcours d'apprentissage personnalisés.

Profil de l'étudiant:
- ID: ${userProfile.id}
- Rôle: ${userProfile.role}

Objectif: ${goal}
Durée: ${duration} jours

Instructions:
- Crée un parcours d'apprentissage structuré et progressif
- Divise le parcours en semaines avec des objectifs hebdomadaires
- Inclus des activités variées (lecture, quiz, pratique)
- Prévois des points de contrôle et d'évaluation
- Adapte la difficulté progressivement
- Inclus des conseils de méthode

Format JSON attendu:
{
  "title": "Titre du parcours",
  "description": "Description générale",
  "totalDays": ${duration},
  "weeks": [
    {
      "weekNumber": 1,
      "theme": "Thème de la semaine",
      "objectives": ["Objectif 1", "Objectif 2"],
      "activities": [
        {
          "day": 1,
          "type": "course/quiz/practice/review",
          "title": "Titre de l'activité",
          "description": "Description",
          "duration": "durée estimée"
        }
      ],
      "checkpoint": "Point de contrôle de la semaine"
    }
  ],
  "tips": ["Conseil 1", "Conseil 2"]
}

Retourne UNIQUEMENT le JSON, sans texte supplémentaire.`;
}

// ============================================================================
// ROUTES
// ============================================================================

// Chat général
app.post("/chat", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = chatSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { message, context } = parsed.data;
    const prompt = buildChatPrompt(message, context);
    const reply = await callOpenAI(
      "Tu es un assistant pédagogique médical francophone expert.",
      prompt
    );

    return response.json({ reply, model: "gpt-4o-mini" });
  } catch (error) {
    return next(error);
  }
});

// Résumé de PDF/Cours
app.post("/summarize", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = summarizeSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { courseId, maxLength } = parsed.data;

    // Récupérer le cours
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { title: true, description: true, pdfUrl: true }
    });

    if (!course) {
      return response.status(404).json({ message: "Course not found" });
    }

    // Note: Dans une implémentation complète, on extrairait le texte du PDF
    // Pour l'instant, on utilise la description du cours
    const content = course.description || "Contenu du cours non disponible";

    const prompt = buildSummarizePrompt(course.title, content, maxLength);
    const summary = await callOpenAI(
      "Tu es un assistant qui crée des résumés pédagogiques.",
      prompt,
      0.5
    );

    return response.json({ 
      summary, 
      courseId,
      courseTitle: course.title,
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

// Explication de chapitre
app.post("/explain", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = explainChapterSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { chapter, detailLevel } = parsed.data;
    const prompt = buildExplainChapterPrompt(chapter, detailLevel);
    const explanation = await callOpenAI(
      "Tu es un professeur de médecine expert et pédagogue.",
      prompt,
      0.7
    );

    return response.json({ 
      explanation, 
      chapter,
      detailLevel,
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

// Génération de flashcards
app.post("/flashcards", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = generateFlashcardsSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { courseId, count, difficulty } = parsed.data;

    // Récupérer le cours
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { title: true, description: true }
    });

    if (!course) {
      return response.status(404).json({ message: "Course not found" });
    }

    const prompt = buildFlashcardsPrompt(course.title, count, difficulty);
    const aiResponse = await callOpenAI(
      "Tu es un assistant qui crée des flashcards pédagogiques en JSON.",
      prompt,
      0.8
    );

    // Parser le JSON
    let flashcards: Array<{ question: string; answer: string; category: string }>;
    try {
      // Extraire le JSON de la réponse
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }
      flashcards = JSON.parse(jsonMatch[0]);
    } catch {
      return response.status(502).json({ message: "Failed to parse AI response" });
    }

    return response.json({ 
      flashcards, 
      courseId,
      courseTitle: course.title,
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

// Génération d'exercices
app.post("/exercises", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = generateExercisesSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { courseId, exerciseType, count, difficulty } = parsed.data;

    // Récupérer le cours
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { title: true, description: true }
    });

    if (!course) {
      return response.status(404).json({ message: "Course not found" });
    }

    const prompt = buildExercisesPrompt(course.title, exerciseType, count, difficulty);
    const aiResponse = await callOpenAI(
      "Tu es un professeur qui crée des exercices pédagogiques en JSON.",
      prompt,
      0.8
    );

    // Parser le JSON
    let exercises: Array<any>;
    try {
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }
      exercises = JSON.parse(jsonMatch[0]);
    } catch {
      return response.status(502).json({ message: "Failed to parse AI response" });
    }

    return response.json({ 
      exercises, 
      courseId,
      courseTitle: course.title,
      exerciseType,
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

// Correction automatique
app.post("/correct", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = correctAnswerSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { questionId, userAnswer, correctAnswer, context } = parsed.data;
    const prompt = buildCorrectionPrompt(
      `Question ${questionId}`,
      userAnswer,
      correctAnswer,
      context
    );
    const correction = await callOpenAI(
      "Tu es un correcteur pédagogique bienveillant et précis.",
      prompt,
      0.7
    );

    // Évaluer si la réponse est correcte (évaluation simple)
    const isCorrect = userAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
    const score = isCorrect ? 100 : 0;

    return response.json({ 
      correction, 
      score,
      isCorrect,
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

// Recommandation de cours
app.post("/recommend", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = recommendCoursesSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId, limit } = parsed.data;

    // Récupérer le profil utilisateur
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true }
    });

    if (!user) {
      return response.status(404).json({ message: "User not found" });
    }

    // Récupérer les cours disponibles
    const courses = await prisma.course.findMany({
      take: limit * 2,
      select: { id: true, title: true, description: true }
    });

    if (courses.length === 0) {
      return response.status(404).json({ message: "No courses available" });
    }

    const prompt = buildRecommendationPrompt(user, courses);
    const aiResponse = await callOpenAI(
      "Tu es un conseiller pédagogique qui recommande des cours en JSON.",
      prompt,
      0.7
    );

    // Parser le JSON
    let recommendations: any;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }
      recommendations = JSON.parse(jsonMatch[0]);
    } catch {
      return response.status(502).json({ message: "Failed to parse AI response" });
    }

    return response.json({ 
      ...recommendations, 
      userId,
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

// Détection des difficultés
app.post("/detect-difficulties", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = detectDifficultiesSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId, courseId } = parsed.data;

    // Récupérer les performances de l'utilisateur
    const whereClause: any = { userId };
    if (courseId) {
      whereClause.quizId = { in: [] }; // À implémenter avec les quiz du cours
    }

    const quizResults = await prisma.quizResult.findMany({
      where: { userId },
      include: {
        quiz: {
          select: { title: true, courseId: true }
        }
      },
      take: 20,
      orderBy: { createdAt: "desc" }
    });

    if (quizResults.length === 0) {
      return response.json({
        difficulties: [],
        overallAssessment: "Pas assez de données pour analyser les difficultés",
        recommendations: ["Commencez par faire quelques quiz pour que l'IA puisse analyser votre niveau"]
      });
    }

    // Analyser les performances
    const performance = quizResults.map(result => ({
      quizTitle: result.quiz.title,
      score: result.score,
      totalQuestions: result.totalQuestions,
      percentage: result.percentage,
      date: result.createdAt
    }));

    const prompt = buildDifficultyDetectionPrompt(performance);
    const aiResponse = await callOpenAI(
      "Tu es un analyste pédagogique qui détecte les difficultés en JSON.",
      prompt,
      0.7
    );

    // Parser le JSON
    let difficulties: any;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }
      difficulties = JSON.parse(jsonMatch[0]);
    } catch {
      return response.status(502).json({ message: "Failed to parse AI response" });
    }

    return response.json({ 
      ...difficulties, 
      userId,
      courseId,
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

// Génération de parcours personnalisé
app.post("/learning-path", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = generateLearningPathSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId, goal, duration } = parsed.data;

    // Récupérer le profil utilisateur
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true }
    });

    if (!user) {
      return response.status(404).json({ message: "User not found" });
    }

    // Récupérer les cours disponibles
    const courses = await prisma.course.findMany({
      select: { id: true, title: true, description: true }
    });

    if (courses.length === 0) {
      return response.status(404).json({ message: "No courses available" });
    }

    const prompt = buildLearningPathPrompt(user, goal, duration);
    const aiResponse = await callOpenAI(
      "Tu es un architecte pédagogique qui crée des parcours d'apprentissage en JSON.",
      prompt,
      0.7
    );

    // Parser le JSON
    let learningPath: any;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }
      learningPath = JSON.parse(jsonMatch[0]);
    } catch {
      return response.status(502).json({ message: "Failed to parse AI response" });
    }

    return response.json({ 
      ...learningPath, 
      userId,
      goal,
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

// Génération de quiz (existante, améliorée)
app.post("/generate-quiz", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = generateQuizSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { courseId, title, level, questionCount, durationSeconds } = parsed.data;

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { title: true, description: true }
    });

    if (!course) {
      return response.status(404).json({ message: "Course not found" });
    }

    const prompt = buildQuizPrompt(course.title, course.description, level, questionCount);
    const aiResponse = await callOpenAI(
      "Tu es un professeur de médecine qui génère des QCM en JSON.",
      prompt,
      0.8
    );

    let questions: Array<any>;
    try {
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error("No JSON found in response");
      }
      questions = JSON.parse(jsonMatch[0]);
    } catch {
      return response.status(502).json({ message: "Failed to parse AI response" });
    }

    return response.status(201).json({
      quiz: {
        courseId,
        title,
        description: `QCM généré par IA sur "${course.title}"`,
        durationSeconds,
        level,
        questions
      },
      model: "gpt-4o-mini"
    });
  } catch (error) {
    return next(error);
  }
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  console.error(error);
  response.status(500).json({ message: "Internal server error" });
});

app.listen(port, () => {
  console.log(`ai-service listening on ${port}`);
});