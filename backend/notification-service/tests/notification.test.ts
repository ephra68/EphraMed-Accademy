import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { prisma } from "@ephramed/database";
import { createApp } from "../src/index";

describe("Notification Service", () => {
  let app: ReturnType<typeof createApp>;
  let server: ReturnType<typeof app.listen>;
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
    await prisma.notification.deleteMany();
    await prisma.user.deleteMany();
  });

  describe("POST /notifications", () => {
    beforeEach(async () => {
      const user = await prisma.user.create({
        data: {
          email: "test@example.com",
          passwordHash: "hash",
        },
      });
      userId = user.id;
    });

    it("should create a notification", async () => {
      const response = await request(app)
        .post("/notifications")
        .send({
          userId,
          title: "Test Notification",
          message: "Test Message",
          type: "info",
        })
        .expect(201);

      expect(response.body.notification.title).toBe("Test Notification");
      expect(response.body.notification.type).toBe("info");
    });

    it("should create notification with default type", async () => {
      const response = await request(app)
        .post("/notifications")
        .send({
          userId,
          title: "Test",
          message: "Test",
        })
        .expect(201);

      expect(response.body.notification.type).toBe("info");
    });
  });

  describe("GET /notifications", () => {
    beforeEach(async () => {
      await prisma.notification.createMany({
        data: [
          {
            userId,
            title: "Notification 1",
            message: "Message 1",
            type: "info",
          },
          {
            userId,
            title: "Notification 2",
            message: "Message 2",
            type: "success",
          },
        ],
      });
    });

    it("should list user notifications", async () => {
      const response = await request(app)
        .get(`/notifications?userId=${userId}`)
        .expect(200);

      expect(response.body.notifications).toHaveLength(2);
    });
  });

  describe("POST /notifications/mark-read", () => {
    beforeEach(async () => {
      const notification = await prisma.notification.create({
        data: {
          userId,
          title: "Test",
          message: "Test",
          type: "info",
        },
      });
    });

    it("should mark notification as read", async () => {
      const notifications = await prisma.notification.findMany({
        where: { userId },
      });
      const notificationId = notifications[0].id;

      const response = await request(app)
        .post("/notifications/mark-read")
        .send({ notificationId })
        .expect(200);

      expect(response.body.message).toBe("Notification marked as read");

      const updated = await prisma.notification.findUnique({
        where: { id: notificationId },
      });
      expect(updated?.readAt).not.toBeNull();
    });
  });

  describe("POST /bulk", () => {
    beforeEach(async () => {
      await prisma.user.createMany({
        data: [
          { email: "user1@example.com", passwordHash: "hash" },
          { email: "user2@example.com", passwordHash: "hash" },
        ],
      });
    });

    it("should create notifications for multiple users", async () => {
      const users = await prisma.user.findMany();
      const userIds = users.map((u) => u.id);

      const response = await request(app)
        .post("/bulk")
        .send({
          userIds,
          title: "Bulk Notification",
          message: "Bulk Message",
          type: "info",
        })
        .expect(201);

      expect(response.body.count).toBe(2);
    });
  });
});