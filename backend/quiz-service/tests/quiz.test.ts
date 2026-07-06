import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { prisma } from "@ephramed/database";
import { createApp } from "../src/index";

describe("Quiz Service", () => {
  let app: ReturnType<typeof createApp>;
  let server: ReturnType<typeof app.listen>;
  let courseId: string;
  let quizId: string;

  beforeAll(() => {
    app = createApp();
    server = app.listen(0);
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.quizQuestion.deleteMany();
    await prisma.quiz.deleteMany();
    await prisma.course.deleteMany();
  });

  describe("POST /courses", () => {
    it("should create a course", async () => {
      const response = await request(app)
        .post("/courses")
        .send({
          title: "Test Course",
          description: "Test Description",
          createdById: "user-123",
        })
        .expect(201);

      expect(response.body.course.title).toBe("Test Course");
      courseId = response.body.course.id;
    });
  });

  describe("POST /quizzes", () => {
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

    it("should create a quiz with questions", async () => {
      const response = await request(app)
        .post("/quizzes")
        .send({
          courseId,
          title: "Test Quiz",
          description: "Test Quiz Description",
          durationSeconds: 600,
          level: "beginner",
          questions: [
            {
              prompt: "What is 2+2?",
              choices: ["3", "4", "5", "6"],
              correctAnswer: "4",
              explanation: "2+2=4",
              points: 1,
              order: 0,
            },
          ],
        })
        .expect(201);

      expect(response.body.quiz.title).toBe("Test Quiz");
      expect(response.body.quiz.questions).toHaveLength(1);
      quizId = response.body.quiz.id;
    });

    it("should reject quiz without questions", async () => {
      const response = await request(app)
        .post("/quizzes")
        .send({
          courseId,
          title: "Test Quiz",
          durationSeconds: 600,
          level: "beginner",
          questions: [],
        })
        .expect(400);

      expect(response.body).toHaveProperty("errors");
    });
  });

  describe("GET /quizzes", () => {
    beforeEach(async () => {
      await prisma.quiz.create({
        data: {
          courseId,
          title: "Quiz 1",
          durationSeconds: 600,
          level: "beginner",
          questions: {
            create: {
              prompt: "Q1",
              choices: ["A", "B", "C", "D"],
              correctAnswer: "A",
              points: 1,
              order: 0,
            },
          },
        },
      });
    });

    it("should list all quizzes", async () => {
      const response = await request(app)
        .get("/quizzes")
        .expect(200);

      expect(response.body.quizzes).toHaveLength(1);
      expect(response.body.quizzes[0].title).toBe("Quiz 1");
    });
  });

  describe("POST /submit-quiz", () => {
    beforeEach(async () => {
      const quiz = await prisma.quiz.create({
        data: {
          courseId,
          title: "Test Quiz",
          durationSeconds: 600,
          level: "beginner",
          questions: {
            create: [
              {
                prompt: "Q1",
                choices: ["A", "B", "C", "D"],
                correctAnswer: "A",
                points: 1,
                order: 0,
              },
              {
                prompt: "Q2",
                choices: ["A", "B", "C", "D"],
                correctAnswer: "B",
                points: 1,
                order: 1,
              },
            ],
          },
        },
      });
      quizId = quiz.id;
    });

    it("should calculate score correctly", async () => {
      const response = await request(app)
        .post("/submit-quiz")
        .send({
          quizId,
          answers: {
            [quizId + "-0"]: "A",
            [quizId + "-1"]: "B",
          },
        })
        .expect(201);

      expect(response.body.result.score).toBe(2);
      expect(response.body.result.percentage).toBe(100);
    });

    it("should calculate partial score", async () => {
      const response = await request(app)
        .post("/submit-quiz")
        .send({
          quizId,
          answers: {
            [quizId + "-0"]: "A",
            [quizId + "-1"]: "A",
          },
        })
        .expect(201);

      expect(response.body.result.score).toBe(1);
      expect(response.body.result.percentage).toBe(50);
    });
  });

  describe("GET /results/:userId", () => {
    beforeEach(async () => {
      const quiz = await prisma.quiz.create({
        data: {
          courseId,
          title: "Test Quiz",
          durationSeconds: 600,
          level: "beginner",
          questions: {
            create: {
              prompt: "Q1",
              choices: ["A", "B", "C", "D"],
              correctAnswer: "A",
              points: 1,
              order: 0,
            },
          },
        },
      });

      await prisma.quizAttempt.create({
        data: {
          quizId: quiz.id,
          userId: "user-123",
          status: "completed",
          score: 1,
          totalQuestions: 1,
        },
      });
    });

    it("should return user results", async () => {
      const response = await request(app)
        .get("/results/user-123")
        .expect(200);

      expect(response.body.results).toHaveLength(1);
      expect(response.body.results[0].score).toBe(1);
    });
  });
});