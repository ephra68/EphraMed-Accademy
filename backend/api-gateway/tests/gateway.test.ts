import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/index";

describe("API Gateway", () => {
  let app: ReturnType<typeof createApp>;
  let server: ReturnType<typeof app.listen>;

  beforeAll(() => {
    app = createApp();
    server = app.listen(0);
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  describe("GET /health", () => {
    it("should return health status", async () => {
      const response = await request(app)
        .get("/health")
        .expect(200);

      expect(response.body.status).toBe("ok");
      expect(response.body.service).toBe("api-gateway");
    });
  });

  describe("Proxy routes", () => {
    it("should proxy to auth service", async () => {
      const response = await request(app)
        .get("/auth/health")
        .expect(200);

      expect(response.body.service).toBe("auth-service");
    });

    it("should proxy to quiz service", async () => {
      const response = await request(app)
        .get("/quiz/health")
        .expect(200);

      expect(response.body.service).toBe("quiz-service");
    });

    it("should proxy to course service", async () => {
      const response = await request(app)
        .get("/courses/health")
        .expect(200);

      expect(response.body.service).toBe("course-service");
    });

    it("should proxy to AI service", async () => {
      const response = await request(app)
        .get("/ai/health")
        .expect(200);

      expect(response.body.service).toBe("ai-service");
    });

    it("should proxy to notification service", async () => {
      const response = await request(app)
        .get("/notifications/health")
        .expect(200);

      expect(response.body.service).toBe("notification-service");
    });

    it("should proxy to admin service", async () => {
      const response = await request(app)
        .get("/admin/health")
        .expect(200);

      expect(response.body.service).toBe("admin-service");
    });
  });

  describe("Security headers", () => {
    it("should include security headers", async () => {
      const response = await request(app)
        .get("/health")
        .expect(200);

      expect(response.headers["x-content-type-options"]).toBe("nosniff");
      expect(response.headers["x-frame-options"]).toBe("DENY");
    });
  });

  describe("CORS", () => {
    it("should handle CORS preflight", async () => {
      const response = await request(app)
        .options("/auth/health")
        .set("Origin", "http://localhost:3000")
        .set("Access-Control-Request-Method", "GET");

      expect(response.headers["access-control-allow-origin"]).toBeDefined();
    });
  });

  describe("Rate limiting", () => {
    it("should allow requests under limit", async () => {
      const response = await request(app)
        .get("/health")
        .expect(200);

      expect(response.status).toBe(200);
    });
  });
});