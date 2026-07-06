import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../src/index";

describe("Prisma Database", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("Connection", () => {
    it("should connect to database", async () => {
      const result = await prisma.$queryRaw`SELECT 1 as value`;
      expect(result).toBeDefined();
    });
  });

  describe("User model", () => {
    it("should create a user", async () => {
      const user = await prisma.user.create({
        data: {
          email: "test@example.com",
          passwordHash: "hashed-password",
          role: "student",
        },
      });

      expect(user.id).toBeDefined();
      expect(user.email).toBe("test@example.com");
      expect(user.role).toBe("student");
    });

    it("should find user by email", async () => {
      const user = await prisma.user.findUnique({
        where: { email: "test@example.com" },
      });

      expect(user).toBeDefined();
      expect(user?.email).toBe("test@example.com");
    });

    it("should enforce unique email", async () => {
      await expect(
        prisma.user.create({
          data: {
            email: "test@example.com",
            passwordHash: "another-hash",
            role: "student",
          },
        })
      ).rejects.toThrow();
    });
  });

  describe("Course model", () => {
    it("should create a course", async () => {
      const course = await prisma.course.create({
        data: {
          title: "Test Course",
          description: "Test Description",
          createdById: "user-123",
        },
      });

      expect(course.id).toBeDefined();
      expect(course.title).toBe("Test Course");
    });

    it("should cascade delete quizzes when course is deleted", async () => {
      const course = await prisma.course.create({
        data: {
          title: "Course to delete",
          description: "Will be deleted",
          createdById: "user-123",
          quizzes: {
            create: {
              title: "Quiz to delete",
              durationSeconds: 600,
              level: "beginner",
            },
          },
        },
        include: {
          quizzes: true,
        },
      });

      expect(course.quizzes).toHaveLength(1);

      await prisma.course.delete({
        where: { id: course.id },
      });

      const quizzes = await prisma.quiz.findMany({
        where: { courseId: course.id },
      });
      expect(quizzes).toHaveLength(0);
    });
  });

  describe("Quiz model", () => {
    let courseId: string;

    beforeAll(async () => {
      const course = await prisma.course.create({
        data: {
          title: "Test Course",
          description: "Test",
          createdById: "user-123",
        },
      });
      courseId = course.id;
    });

    it("should create a quiz with questions", async () => {
      const quiz = await prisma.quiz.create({
        data: {
          courseId,
          title: "Test Quiz",
          durationSeconds: 600,
          level: "beginner",
          questions: {
            create: {
              prompt: "What is 2+2?",
              choices: ["3", "4", "5", "6"],
              correctAnswer: "4",
              points: 1,
              order: 0,
            },
          },
        },
        include: {
          questions: true,
        },
      });

      expect(quiz.id).toBeDefined();
      expect(quiz.questions).toHaveLength(1);
    });
  });

  describe("Notification model", () => {
    it("should create a notification", async () => {
      const user = await prisma.user.create({
        data: {
          email: "notif@example.com",
          passwordHash: "hash",
          role: "student",
        },
      });

      const notification = await prisma.notification.create({
        data: {
          userId: user.id,
          title: "Test",
          message: "Test message",
          type: "info",
        },
      });

      expect(notification.id).toBeDefined();
      expect(notification.readAt).toBeNull();
    });

    it("should mark notification as read", async () => {
      const notification = await prisma.notification.create({
        data: {
          userId: "user-123",
          title: "Test",
          message: "Test",
          type: "info",
        },
      });

      const updated = await prisma.notification.update({
        where: { id: notification.id },
        data: { readAt: new Date() },
      });

      expect(updated.readAt).not.toBeNull();
    });
  });

  describe("RefreshToken model", () => {
    it("should create a refresh token", async () => {
      const user = await prisma.user.create({
        data: {
          email: "token@example.com",
          passwordHash: "hash",
          role: "student",
        },
      });

      const refreshToken = await prisma.refreshToken.create({
        data: {
          tokenHash: "hashed-token",
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      expect(refreshToken.id).toBeDefined();
      expect(refreshToken.revokedAt).toBeNull();
    });

    it("should revoke a token", async () => {
      const token = await prisma.refreshToken.create({
        data: {
          tokenHash: "token-to-revoke",
          userId: "user-123",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      const revoked = await prisma.refreshToken.update({
        where: { id: token.id },
        data: { revokedAt: new Date() },
      });

      expect(revoked.revokedAt).not.toBeNull();
    });
  });

  describe("Relations", () => {
    it("should fetch user with refresh tokens", async () => {
      const user = await prisma.user.create({
        data: {
          email: "relations@example.com",
          passwordHash: "hash",
          role: "student",
          refreshTokens: {
            create: {
              tokenHash: "token-1",
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
          },
        },
        include: {
          refreshTokens: true,
        },
      });

      expect(user.refreshTokens).toHaveLength(1);
    });

    it("should fetch course with quizzes", async () => {
      const course = await prisma.course.create({
        data: {
          title: "Course with quizzes",
          description: "Test",
          createdById: "user-123",
          quizzes: {
            create: {
              title: "Quiz 1",
              durationSeconds: 600,
              level: "beginner",
            },
          },
        },
        include: {
          quizzes: true,
        },
      });

      expect(course.quizzes).toHaveLength(1);
    });
  });
});