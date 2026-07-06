import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { prisma } from "@ephramed/database";
import { createApp } from "../src/index";

describe("Auth Service", () => {
  let app: ReturnType<typeof createApp>;
  let server: ReturnType<typeof app.listen>;
  let authToken: string;

  beforeAll(() => {
    app = createApp();
    server = app.listen(0);
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Nettoyer la base de données avant chaque test
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
  });

  describe("POST /register", () => {
    it("should register a new user", async () => {
      const response = await request(app)
        .post("/register")
        .send({
          email: "test@example.com",
          password: "SecurePass123",
          role: "student",
        })
        .expect(201);

      expect(response.body).toHaveProperty("user");
      expect(response.body).toHaveProperty("accessToken");
      expect(response.body).toHaveProperty("refreshToken");
      expect(response.body.user.email).toBe("test@example.com");
      expect(response.body.user.role).toBe("student");
    });

    it("should reject duplicate email", async () => {
      await request(app)
        .post("/register")
        .send({
          email: "test@example.com",
          password: "SecurePass123",
        });

      const response = await request(app)
        .post("/register")
        .send({
          email: "test@example.com",
          password: "SecurePass123",
        })
        .expect(409);

      expect(response.body.message).toBe("Email already registered");
    });

    it("should reject weak password", async () => {
      const response = await request(app)
        .post("/register")
        .send({
          email: "test@example.com",
          password: "weak",
        })
        .expect(400);

      expect(response.body).toHaveProperty("errors");
    });
  });

  describe("POST /login", () => {
    beforeEach(async () => {
      await request(app)
        .post("/register")
        .send({
          email: "test@example.com",
          password: "SecurePass123",
        });
    });

    it("should login with correct credentials", async () => {
      const response = await request(app)
        .post("/login")
        .send({
          email: "test@example.com",
          password: "SecurePass123",
        })
        .expect(200);

      expect(response.body).toHaveProperty("user");
      expect(response.body).toHaveProperty("accessToken");
      expect(response.body).toHaveProperty("refreshToken");
      authToken = response.body.accessToken;
    });

    it("should reject wrong password", async () => {
      const response = await request(app)
        .post("/login")
        .send({
          email: "test@example.com",
          password: "WrongPassword",
        })
        .expect(401);

      expect(response.body.message).toBe("Invalid email or password");
    });

    it("should reject non-existent user", async () => {
      const response = await request(app)
        .post("/login")
        .send({
          email: "nonexistent@example.com",
          password: "SecurePass123",
        })
        .expect(401);

      expect(response.body.message).toBe("Invalid email or password");
    });
  });

  describe("POST /refresh", () => {
    let refreshToken: string;

    beforeEach(async () => {
      const response = await request(app)
        .post("/register")
        .send({
          email: "test@example.com",
          password: "SecurePass123",
        });
      refreshToken = response.body.refreshToken;
    });

    it("should refresh access token", async () => {
      const response = await request(app)
        .post("/refresh")
        .send({ refreshToken })
        .expect(200);

      expect(response.body).toHaveProperty("accessToken");
      expect(response.body).toHaveProperty("refreshToken");
    });

    it("should reject invalid refresh token", async () => {
      const response = await request(app)
        .post("/refresh")
        .send({ refreshToken: "invalid-token" })
        .expect(401);

      expect(response.body.message).toBe("Invalid or expired refresh token");
    });
  });

  describe("GET /me", () => {
    it("should return current user with valid token", async () => {
      const registerResponse = await request(app)
        .post("/register")
        .send({
          email: "test@example.com",
          password: "SecurePass123",
        });

      const token = registerResponse.body.accessToken;

      const response = await request(app)
        .get("/me")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(response.body.user.email).toBe("test@example.com");
    });

    it("should reject without token", async () => {
      await request(app).get("/me").expect(401);
    });

    it("should reject with invalid token", async () => {
      await request(app)
        .get("/me")
        .set("Authorization", "Bearer invalid-token")
        .expect(401);
    });
  });
});