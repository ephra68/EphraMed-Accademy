import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { prisma } from "@ephramed/database";
import { createApp } from "../src/index";

describe("Admin Service", () => {
  let app: ReturnType<typeof createApp>;
  let server: ReturnType<typeof app.listen>;
  let adminToken: string;
  let userId: string;

  beforeAll(() => {
    app = createApp();
    server = app.listen(0);
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.quizResult.deleteMany();
    await prisma.quizAttempt.deleteMany();
    await prisma.quizQuestion.deleteMany();
    await prisma.quiz.deleteMany();
    await prisma.course.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
  });

  describe("GET /stats", () => {
    it("should return admin stats", async () => {
      const response = await request(app)
        .get("/stats")
        .set("Authorization", "Bearer admin-token")
        .expect(200);

      expect(response.body.stats).toHaveProperty("totalStudents");
      expect(response.body.stats).toHaveProperty("totalTeachers");
      expect(response.body.stats).toHaveProperty("totalCourses");
      expect(response.body.stats).toHaveProperty("totalQuizzes");
    });

    it("should reject without auth", async () => {
      await request(app).get("/stats").expect(401);
    });
  });

  describe("GET /users", () => {
    beforeEach(async () => {
      await prisma.user.createMany({
        data: [
          { email: "student@test.com", passwordHash: "hash", role: "student" },
          { email: "teacher@test.com", passwordHash: "hash", role: "teacher" },
          { email: "admin@test.com", passwordHash: "hash", role: "admin" },
        ],
      });
    });

    it("should list all users with pagination", async () => {
      const response = await request(app)
        .get("/users?page=1&limit=10")
        .set("Authorization", "Bearer admin-token")
        .expect(200);

      expect(response.body.users).toHaveLength(3);
      expect(response.body.pagination.total).toBe(3);
    });

    it("should filter users by role", async () => {
      const response = await request(app)
        .get("/users?role=student")
        .set("Authorization", "Bearer admin-token")
        .expect(200);

      expect(response.body.users).toHaveLength(1);
      expect(response.body.users[0].role).toBe("student");
    });

    it("should search users by email", async () => {
      const response = await request(app)
        .get("/users?search=student")
        .set("Authorization", "Bearer admin-token")
        .expect(200);

      expect(response.body.users.length).toBeGreaterThan(0);
    });
  });

  describe("PATCH /users/:id/role", () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: "student@test.com",
          passwordHash: "hash",
          role: "student",
        },
      });
      userId = user.id;
    });

    it("should update user role", async () => {
      const response = await request(app)
        .patch(`/users/${userId}/role`)
        .set("Authorization", "Bearer admin-token")
        .send({ role: "teacher" })
        .expect(200);

      expect(response.body.user.role).toBe("teacher");
    });

    it("should reject invalid role", async () => {
      const response = await request(app)
        .patch(`/users/${userId}/role`)
        .set("Authorization", "Bearer admin-token")
        .send({ role: "invalid" })
        .expect(400);

      expect(response.body).toHaveProperty("errors");
    });
  });

  describe("DELETE /users/:id", () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: "delete@test.com",
          passwordHash: "hash",
          role: "student",
        },
      });
      userId = user.id;
    });

    it("should delete user", async () => {
      const response = await request(app)
        .delete(`/users/${userId}`)
        .set("Authorization", "Bearer admin-token")
        .expect(200);

      expect(response.body.message).toBe("User deleted successfully");

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });
      expect(user).toBeNull();
    });
  });

  describe("GET /courses", () => {
    beforeEach(async () => {
      await prisma.course.createMany({
        data: [
          { title: "Course 1", description: "Desc 1", createdById: "user-1" },
          { title: "Course 2", description: "Desc 2", createdById: "user-2" },
        ],
      });
    });

    it("should list all courses", async () => {
      const response = await request(app)
        .get("/courses")
        .set("Authorization", "Bearer admin-token")
        .expect(200);

      expect(response.body.courses).toHaveLength(2);
    });
  });

  describe("GET /quizzes", () => {
    beforeEach(async () => {
      const course = await prisma.course.create({
        data: { title: "Course", description: "Desc", createdById: "user-1" },
      });
      await prisma.quiz.createMany({
        data: [
          { courseId: course.id, title: "Quiz 1", durationSeconds: 600, level: "beginner" },
          { courseId: course.id, title: "Quiz 2", durationSeconds: 600, level: "advanced" },
        ],
      });
    });

    it("should list all quizzes", async () => {
      const response = await request(app)
        .get("/quizzes")
        .set("Authorization", "Bearer admin-token")
        .expect(200);

      expect(response.body.quizzes).toHaveLength(2);
    });
  });

  describe("POST /notifications/broadcast", () => {
    beforeEach(async () => {
      await prisma.user.createMany({
        data: [
          { email: "user1@test.com", passwordHash: "hash" },
          { email: "user2@test.com", passwordHash: "hash" },
        ],
      });
    });

    it("should broadcast notification to all users", async () => {
      const response = await request(app)
        .post("/notifications/broadcast")
        .set("Authorization", "Bearer admin-token")
        .send({
          title: "Broadcast",
          message: "Message",
          type: "info",
        })
        .expect(201);

      expect(response.body.count).toBe(2);
    });
  });

  describe("GET /analytics/quiz-performance", () => {
    it("should return quiz analytics", async () => {
      const response = await request(app)
        .get("/analytics/quiz-performance")
        .set("Authorization", "Bearer admin-token")
        .expect(200);

      expect(response.body.analytics).toHaveProperty("totalResults");
      expect(response.body.analytics).toHaveProperty("averagePercentage");
      expect(response.body.analytics).toHaveProperty("byLevel");
    });
  });
});