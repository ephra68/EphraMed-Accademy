import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { prisma } from "@ephramed/database";
import { createApp } from "../src/index";

describe("Course Service", () => {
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
      expect(response.body.course.description).toBe("Test Description");
      courseId = response.body.course.id;
    });

    it("should reject course with short title", async () => {
      const response = await request(app)
        .post("/courses")
        .send({
          title: "AB",
          description: "Test Description",
          createdById: "user-123",
        })
        .expect(400);

      expect(response.body).toHaveProperty("errors");
    });
  });

  describe("GET /courses", () => {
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

    it("should list all courses", async () => {
      const response = await request(app)
        .get("/courses")
        .expect(200);

      expect(response.body.courses).toHaveLength(1);
      expect(response.body.courses[0].title).toBe("Test Course");
    });
  });

  describe("GET /courses/:id", () => {
    it("should get course by id", async () => {
      const response = await request(app)
        .get(`/courses/${courseId}`)
        .expect(200);

      expect(response.body.course.id).toBe(courseId);
      expect(response.body.course.title).toBe("Test Course");
    });

    it("should return 404 for non-existent course", async () => {
      const response = await request(app)
        .get("/courses/non-existent-id")
        .expect(404);

      expect(response.body.message).toBe("Course not found");
    });
  });

  describe("PUT /courses/:id", () => {
    it("should update course", async () => {
      const response = await request(app)
        .put(`/courses/${courseId}`)
        .send({
          title: "Updated Course",
        })
        .expect(200);

      expect(response.body.course.title).toBe("Updated Course");
    });
  });

  describe("DELETE /courses/:id", () => {
    it("should delete course", async () => {
      const response = await request(app)
        .delete(`/courses/${courseId}`)
        .expect(200);

      expect(response.body.message).toBe("Course deleted");

      const getResponse = await request(app)
        .get(`/courses/${courseId}`)
        .expect(404);
    });
  });

  describe("POST /upload", () => {
    it("should create course with PDF", async () => {
      const response = await request(app)
        .post("/upload")
        .send({
          title: "Course with PDF",
          description: "Test Description",
          createdById: "user-123",
          pdfData: "JVBERi0xLjQK...",
          pdfFileName: "test.pdf",
        })
        .expect(201);

      expect(response.body.course.title).toBe("Course with PDF");
      expect(response.body.course.pdfUrl).toContain("data:application/pdf;base64,");
    });
  });
});