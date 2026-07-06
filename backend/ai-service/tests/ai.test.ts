import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { prisma } from "@ephramed/database";
import { createApp } from "../src/index";

describe("AI Service", () => {
  let app: ReturnType<typeof createApp>;
  let server: ReturnType<typeof app.listen>;
  let courseId: string;

  beforeAll(() => {
    app = createApp();
    server = app.listen(0);
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.course.deleteMany();
  });

  describe("POST /chat", () => {
    it("should return simulation response when no API key", async () => {
      const response = await request(app)
        .post("/chat")
        .send({
          message: "What is hypertension?",
        })
        .expect(200);

      expect(response.body).toHaveProperty("reply");
      expect(response.body.model).toBe("simulation");
    });

    it("should reject empty message", async () => {
      const response = await request(app)
        .post("/chat")
        .send({
          message: "",
        })
        .expect(400);

      expect(response.body).toHaveProperty("errors");
    });
  });

  describe("POST /generate-quiz", () => {
    beforeEach(async () => {
      const course = await prisma.course.create({
        data: {
          title: "Test Course",
          description: "Test Description",
          createdById: "user-123",
        },
      });
      courseId = course.id;
    });

    it("should generate quiz in simulation mode", async () => {
      const response = await request(app)
        .post("/generate-quiz")
        .send({
          courseId,
          title: "Generated Quiz",
          level: "beginner",
          questionCount: 3,
          durationSeconds: 300,
        })
        .expect(201);

      expect(response.body.quiz.title).toBe("Generated Quiz");
      expect(response.body.quiz.questions).toHaveLength(3);
      expect(response.body.model).toBe("simulation");
    });

    it("should reject non-existent course", async () => {
      const response = await request(app)
        .post("/generate-quiz")
        .send({
          courseId: "non-existent-id",
          title: "Generated Quiz",
          level: "beginner",
        })
        .expect(404);

      expect(response.body.message).toBe("Course not found");
    });
  });
});