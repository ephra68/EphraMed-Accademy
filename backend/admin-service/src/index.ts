import cors from "cors";
import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "@ephramed/database";
import { createHealthResponse, readPort } from "@ephramed/utilities";
import { authenticate, requireRole } from "@ephramed/auth-middleware";

const app = express();
const port = readPort(process.env.ADMIN_SERVICE_PORT, 4006);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("admin-service"));
});

// ─── Schémas de validation ────────────────────────────────────
const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  role: z.enum(["student", "teacher", "admin"]).optional(),
  sortBy: z.string().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc")
});

const updateRoleSchema = z.object({
  role: z.enum(["student", "teacher", "admin"])
});

const broadcastNotificationSchema = z.object({
  title: z.string().min(1),
  message: z.string().min(1),
  type: z.enum(["info", "success", "warning", "exam"]).default("info")
});

// ─── Helpers ──────────────────────────────────────────────────
function toStatsResponse(stats: {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalQuizzes: number;
  totalQuizAttempts: number;
  totalNotifications: number;
  recentUsers: Array<{ id: string; email: string; role: string; createdAt: Date }>;
  recentCourses: Array<{ id: string; title: string; createdAt: Date }>;
  quizPassRate: number;
  usersByRole: Array<{ role: string; count: bigint }>;
}) {
  return {
    totalStudents: stats.totalStudents,
    totalTeachers: stats.totalTeachers,
    totalCourses: stats.totalCourses,
    totalQuizzes: stats.totalQuizzes,
    totalQuizAttempts: stats.totalQuizAttempts,
    totalNotifications: stats.totalNotifications,
    recentUsers: stats.recentUsers.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString()
    })),
    recentCourses: stats.recentCourses.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString()
    })),
    quizPassRate: stats.quizPassRate,
    usersByRole: stats.usersByRole.map((r) => ({
      role: r.role,
      count: Number(r.count)
    }))
  };
}

function toUserResponse(user: {
  id: string;
  email: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
  _count?: { courses: number; quizAttempts: number; notifications: number };
}) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    ...(user._count ? { _count: user._count } : {})
  };
}

// ─── Routes ───────────────────────────────────────────────────

// GET /stats — Statistiques globales du tableau de bord
app.get(
  "/stats",
  authenticate,
  requireRole("admin"),
  async (_request: Request, response: Response, next: NextFunction) => {
    try {
      const [
        totalStudents,
        totalTeachers,
        totalCourses,
        totalQuizzes,
        totalQuizAttempts,
        totalNotifications,
        recentUsers,
        recentCourses,
        quizResults,
        usersByRole
      ] = await Promise.all([
        prisma.user.count({ where: { role: "student" } }),
        prisma.user.count({ where: { role: "teacher" } }),
        prisma.course.count(),
        prisma.quiz.count(),
        prisma.quizAttempt.count(),
        prisma.notification.count(),
        prisma.user.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, email: true, role: true, createdAt: true }
        }),
        prisma.course.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, title: true, createdAt: true }
        }),
        prisma.quizResult.aggregate({
          _avg: { percentage: true },
          _count: true
        }),
        prisma.$queryRawUnsafe<Array<{ role: string; count: bigint }>>(
          'SELECT role, COUNT(*)::bigint as count FROM "User" GROUP BY role ORDER BY count DESC'
        )
      ]);

      const quizPassRate = quizResults._avg.percentage ?? 0;

      response.json({
        stats: toStatsResponse({
          totalStudents,
          totalTeachers,
          totalCourses,
          totalQuizzes,
          totalQuizAttempts,
          totalNotifications,
          recentUsers,
          recentCourses,
          quizPassRate: Math.round(quizPassRate * 100) / 100,
          usersByRole
        })
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /users — Liste paginée des utilisateurs avec recherche et filtre
app.get(
  "/users",
  authenticate,
  requireRole("admin"),
  async (request: Request, response: Response, next: NextFunction) => {
    const parsed = paginationSchema.safeParse(request.query);
    if (!parsed.success) {
      return response.status(400).json({ errors: parsed.error.flatten() });
    }

    try {
      const { page, limit, search, role, sortBy, sortOrder } = parsed.data;
      const skip = (page - 1) * limit;

      const where: Record<string, unknown> = {};
      if (search) {
        where.OR = [
          { email: { contains: search, mode: "insensitive" } },
          { id: { contains: search } }
        ];
      }
      if (role) {
        where.role = role;
      }

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          orderBy: { [sortBy]: sortOrder },
          skip,
          take: limit,
          include: {
            _count: {
              select: {
                courses: true,
                quizAttempts: true,
                notifications: true
              }
            }
          }
        }),
        prisma.user.count({ where })
      ]);

      response.json({
        users: users.map(toUserResponse),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /users/:id — Détail d'un utilisateur
app.get(
  "/users/:id",
  authenticate,
  requireRole("admin"),
  async (request: Request, response: Response, next: NextFunction) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: request.params.id },
        include: {
          _count: {
            select: {
              courses: true,
              quizAttempts: true,
              quizResults: true,
              notifications: true
            }
          }
        }
      });

      if (!user) {
        return response.status(404).json({ message: "User not found" });
      }

      // Récupérer les dernières activités
      const lastResults = await prisma.quizResult.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          quiz: { select: { title: true } }
        }
      });

      response.json({
        user: toUserResponse(user),
        recentResults: lastResults.map((r) => ({
          id: r.id,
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
  }
);

// PATCH /users/:id/role — Modifier le rôle d'un utilisateur
app.patch(
  "/users/:id/role",
  authenticate,
  requireRole("admin"),
  async (request: Request, response: Response, next: NextFunction) => {
    const parsed = updateRoleSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ errors: parsed.error.flatten() });
    }

    try {
      const existingUser = await prisma.user.findUnique({
        where: { id: request.params.id }
      });

      if (!existingUser) {
        return response.status(404).json({ message: "User not found" });
      }

      // Empêcher l'admin de se rétrograder lui-même
      const authenticatedUser = (request as unknown as { user?: { id: string } }).user;
      if (authenticatedUser?.id === request.params.id && parsed.data.role !== "admin") {
        return response.status(400).json({ message: "You cannot remove your own admin role" });
      }

      const updatedUser = await prisma.user.update({
        where: { id: request.params.id },
        data: { role: parsed.data.role }
      });

      response.json({ user: toUserResponse(updatedUser) });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /users/:id — Supprimer un utilisateur
app.delete(
  "/users/:id",
  authenticate,
  requireRole("admin"),
  async (request: Request, response: Response, next: NextFunction) => {
    try {
      const existingUser = await prisma.user.findUnique({
        where: { id: request.params.id }
      });

      if (!existingUser) {
        return response.status(404).json({ message: "User not found" });
      }

      // Empêcher l'auto-suppression
      const authenticatedUser = (request as unknown as { user?: { id: string } }).user;
      if (authenticatedUser?.id === request.params.id) {
        return response.status(400).json({ message: "You cannot delete your own account" });
      }

      await prisma.user.delete({
        where: { id: request.params.id }
      });

      response.json({ message: "User deleted successfully" });
    } catch (error) {
      next(error);
    }
  }
);

// GET /courses — Tous les cours avec pagination
app.get(
  "/courses",
  authenticate,
  requireRole("admin"),
  async (request: Request, response: Response, next: NextFunction) => {
    const parsed = paginationSchema.safeParse(request.query);
    if (!parsed.success) {
      return response.status(400).json({ errors: parsed.error.flatten() });
    }

    try {
      const { page, limit, search, sortBy, sortOrder } = parsed.data;
      const skip = (page - 1) * limit;

      const where: Record<string, unknown> = {};
      if (search) {
        where.OR = [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } }
        ];
      }

      const [courses, total] = await Promise.all([
        prisma.course.findMany({
          where,
          orderBy: { [sortBy]: sortOrder },
          skip,
          take: limit,
          include: {
            createdBy: {
              select: { id: true, email: true, role: true }
            },
            _count: {
              select: { quizzes: true }
            }
          }
        }),
        prisma.course.count({ where })
      ]);

      response.json({
        courses: courses.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          pdfUrl: c.pdfUrl ?? undefined,
          createdBy: c.createdBy,
          quizCount: c._count.quizzes,
          createdAt: c.createdAt.toISOString(),
          updatedAt: c.updatedAt.toISOString()
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /quizzes — Tous les quizzes avec pagination
app.get(
  "/quizzes",
  authenticate,
  requireRole("admin"),
  async (request: Request, response: Response, next: NextFunction) => {
    const parsed = paginationSchema.safeParse(request.query);
    if (!parsed.success) {
      return response.status(400).json({ errors: parsed.error.flatten() });
    }

    try {
      const { page, limit, search, sortBy, sortOrder } = parsed.data;
      const skip = (page - 1) * limit;

      const where: Record<string, unknown> = {};
      if (search) {
        where.OR = [
          { title: { contains: search, mode: "insensitive" } },
          { level: { contains: search, mode: "insensitive" } }
        ];
      }

      const [quizzes, total] = await Promise.all([
        prisma.quiz.findMany({
          where,
          orderBy: { [sortBy]: sortOrder },
          skip,
          take: limit,
          include: {
            course: {
              select: { id: true, title: true }
            },
            _count: {
              select: { questions: true, attempts: true }
            }
          }
        }),
        prisma.quiz.count({ where })
      ]);

      response.json({
        quizzes: quizzes.map((q) => ({
          id: q.id,
          title: q.title,
          description: q.description ?? undefined,
          durationSeconds: q.durationSeconds,
          level: q.level,
          course: q.course,
          questionCount: q._count.questions,
          attemptCount: q._count.attempts,
          createdAt: q.createdAt.toISOString(),
          updatedAt: q.updatedAt.toISOString()
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /notifications/broadcast — Notification à tous les utilisateurs
app.post(
  "/notifications/broadcast",
  authenticate,
  requireRole("admin"),
  async (request: Request, response: Response, next: NextFunction) => {
    const parsed = broadcastNotificationSchema.safeParse(request.body);
    if (!parsed.success) {
      return response.status(400).json({ errors: parsed.error.flatten() });
    }

    try {
      const { title, message, type } = parsed.data;

      // Récupérer tous les IDs utilisateurs
      const users = await prisma.user.findMany({
        select: { id: true }
      });

      // Créer une notification pour chaque utilisateur
      const notifications = await prisma.notification.createMany({
        data: users.map((user) => ({
          userId: user.id,
          title,
          message,
          type
        }))
      });

      response.status(201).json({
        message: `Notification broadcast to ${notifications.count} users`,
        count: notifications.count
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /users/export — Export CSV des utilisateurs
app.get(
  "/users/export",
  authenticate,
  requireRole("admin"),
  async (_request: Request, response: Response, next: NextFunction) => {
    try {
      const users = await prisma.user.findMany({
        orderBy: { createdAt: "desc" }
      });

      const csvHeader = "id,email,role,createdAt,updatedAt\n";
      const csvRows = users
        .map((u) => `${u.id},${u.email},${u.role},${u.createdAt.toISOString()},${u.updatedAt.toISOString()}`)
        .join("\n");

      response.setHeader("Content-Type", "text/csv");
      response.setHeader("Content-Disposition", "attachment; filename=users-export.csv");
      response.send(csvHeader + csvRows);
    } catch (error) {
      next(error);
    }
  }
);

// GET /analytics/quiz-performance — Performances générales des quizzes
app.get(
  "/analytics/quiz-performance",
  authenticate,
  requireRole("admin"),
  async (_request: Request, response: Response, next: NextFunction) => {
    try {
      const results = await prisma.quizResult.findMany({
        include: {
          quiz: { select: { title: true, level: true } },
          user: { select: { email: true } }
        },
        orderBy: { createdAt: "desc" },
        take: 100
      });

      // Statistiques globales
      const totalResults = results.length;
      const avgPercentage = totalResults > 0
        ? results.reduce((sum, r) => sum + r.percentage, 0) / totalResults
        : 0;

      // Répartition par niveau
      const byLevel: Record<string, { count: number; avgScore: number }> = {};
      for (const r of results) {
        if (!byLevel[r.quiz.level]) {
          byLevel[r.quiz.level] = { count: 0, avgScore: 0 };
        }
        byLevel[r.quiz.level].count++;
        byLevel[r.quiz.level].avgScore += r.percentage;
      }
      for (const level of Object.keys(byLevel)) {
        byLevel[level].avgScore = Math.round((byLevel[level].avgScore / byLevel[level].count) * 100) / 100;
      }

      response.json({
        analytics: {
          totalResults,
          averagePercentage: Math.round(avgPercentage * 100) / 100,
          byLevel
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ─── Gestion des erreurs ──────────────────────────────────────
app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  console.error(error);
  response.status(500).json({ message: "Internal server error" });
});

app.listen(port, () => {
  console.log(`admin-service listening on ${port}`);
});