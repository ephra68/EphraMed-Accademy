import cors from "cors";
import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "@ephramed/database";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.QUIZ_SERVICE_PORT, 4002);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("quiz-service"));
});

// Schemas
const createQuizSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().min(2),
  description: z.string().optional(),
  durationSeconds: z.number().int().positive(),
  level: z.string().min(1),
  questions: z.array(
    z.object({
      prompt: z.string().min(1),
      choices: z.array(z.string()),
      correctAnswer: z.string().min(1),
      explanation: z.string().optional(),
      points: z.number().int().positive().default(1),
      order: z.number().int().nonnegative()
    })
  ).min(1)
});

const submitQuizSchema = z.object({
  quizId: z.string().min(1),
  answers: z.record(z.string())
});

// Helpers
function toQuizResponse(quiz: {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  level: string;
  createdAt: Date;
  updatedAt: Date;
  questions: Array<{
    id: string;
    prompt: string;
    choices: unknown;
    correctAnswer: string;
    explanation: string | null;
    points: number;
    order: number;
  }>;
}) {
  return {
    id: quiz.id,
    courseId: quiz.courseId,
    title: quiz.title,
    description: quiz.description ?? undefined,
    durationSeconds: quiz.durationSeconds,
    level: quiz.level,
    createdAt: quiz.createdAt.toISOString(),
    updatedAt: quiz.updatedAt.toISOString(),
    questions: quiz.questions.map((q: {
      id: string;
      prompt: string;
      choices: unknown;
      correctAnswer: string;
      explanation: string | null;
      points: number;
      order: number;
    }) => ({
      id: q.id,
      prompt: q.prompt,
      choices: q.choices,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation ?? undefined,
      points: q.points,
      order: q.order
    }))
  };
}

function toQuizSummary(quiz: {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  level: string;
  createdAt: Date;
  _count: { questions: number };
}) {
  return {
    id: quiz.id,
    courseId: quiz.courseId,
    title: quiz.title,
    description: quiz.description ?? undefined,
    durationSeconds: quiz.durationSeconds,
    level: quiz.level,
    questionCount: quiz._count.questions,
    createdAt: quiz.createdAt.toISOString()
  };
}

function calculateScore(questions: Array<{ id: string; correctAnswer: string; points: number }>, answers: Record<string, string>) {
  let totalPoints = 0;
  let earnedPoints = 0;

  for (const question of questions) {
    totalPoints += question.points;
    const userAnswer = answers[question.id];
    if (userAnswer && userAnswer === question.correctAnswer) {
      earnedPoints += question.points;
    }
  }

  const percentage = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;
  return {
    score: earnedPoints,
    totalQuestions: questions.length,
    totalPoints,
    percentage: Math.round(percentage * 100) / 100
  };
}

// Routes
app.get("/quizzes", async (_request, response, next) => {
  try {
    const quizzes = await prisma.quiz.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { questions: true } }
      }
    });

    response.json({ quizzes: quizzes.map(toQuizSummary) });
  } catch (error) {
    next(error);
  }
});

app.get("/quizzes/:id", async (request, response, next) => {
  try {
    const quiz = await prisma.quiz.findUnique({
      where: { id: request.params.id },
      include: {
        questions: { orderBy: { order: "asc" } }
      }
    });

    if (!quiz) {
      return response.status(404).json({ message: "Quiz not found" });
    }

    response.json({ quiz: toQuizResponse(quiz) });
  } catch (error) {
    next(error);
  }
});

app.get("/courses/:courseId/quizzes", async (request, response, next) => {
  try {
    const quizzes = await prisma.quiz.findMany({
      where: { courseId: request.params.courseId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { questions: true } }
      }
    });

    response.json({ quizzes: quizzes.map(toQuizSummary) });
  } catch (error) {
    next(error);
  }
});

app.post("/quizzes", async (request, response, next) => {
  const parsed = createQuizSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const quiz = await prisma.quiz.create({
      data: {
        courseId: parsed.data.courseId,
        title: parsed.data.title,
        description: parsed.data.description,
        durationSeconds: parsed.data.durationSeconds,
        level: parsed.data.level,
        questions: {
          create: parsed.data.questions.map((q: {
            prompt: string;
            choices: string[];
            correctAnswer: string;
            explanation?: string | undefined;
            points: number;
            order: number;
          }) => ({
            prompt: q.prompt,
            choices: q.choices,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            points: q.points,
            order: q.order
          }))
        }
      },
      include: { questions: true }
    });

    response.status(201).json({ quiz: toQuizResponse(quiz) });
  } catch (error) {
    next(error);
  }
});

app.post("/submit-quiz", async (request, response, next) => {
  const parsed = submitQuizSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const quiz = await prisma.quiz.findUnique({
      where: { id: parsed.data.quizId },
      include: { questions: true }
    });

    if (!quiz) {
      return response.status(404).json({ message: "Quiz not found" });
    }

    const { score, totalQuestions, totalPoints, percentage } = calculateScore(quiz.questions, parsed.data.answers);

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id,
        userId: request.body.userId || "anonymous",
        answers: parsed.data.answers,
        status: "completed",
        submittedAt: new Date(),
        score,
        totalQuestions
      }
    });

    const result = await prisma.quizResult.create({
      data: {
        attemptId: attempt.id,
        quizId: quiz.id,
        userId: request.body.userId || "anonymous",
        score,
        totalQuestions,
        percentage
      }
    });

    response.status(201).json({
      attempt: {
        id: attempt.id,
        quizId: attempt.quizId,
        status: attempt.status,
        startedAt: attempt.startedAt.toISOString(),
        submittedAt: attempt.submittedAt?.toISOString(),
        score: attempt.score,
        totalQuestions: attempt.totalQuestions
      },
      result: {
        id: result.id,
        score: result.score,
        totalQuestions: result.totalQuestions,
        percentage: result.percentage,
        createdAt: result.createdAt.toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
});

app.get("/results/:userId", async (request, response, next) => {
  try {
    const results = await prisma.quizResult.findMany({
      where: { userId: request.params.userId },
      orderBy: { createdAt: "desc" },
      include: {
        quiz: { select: { title: true, courseId: true } }
      }
    });

    response.json({
      results: results.map((r) => ({
        id: r.id,
        quizId: r.quizId,
        quizTitle: r.quiz.title,
        score: r.score,
        totalQuestions: r.totalQuestions,
        percentage: r.percentage,
        createdAt: r.createdAt.toISOString()
      }))
    });
  } catch (error) {
    next(error);
  }
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  console.error(error);
  response.status(500).json({ message: "Internal server error" });
});

app.listen(port, () => {
  console.log(`quiz-service listening on ${port}`);
});