import cors from "cors";
import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "@ephramed/database";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.NOTIFICATION_SERVICE_PORT, 4005);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("notification-service"));
});

// Schemas
const sendNotificationSchema = z.object({
  userId: z.string().min(1),
  title: z.string().min(1),
  message: z.string().min(1),
  type: z.enum(["info", "success", "warning", "exam"]).default("info")
});

const sendBulkSchema = z.object({
  userIds: z.array(z.string().min(1)).min(1),
  title: z.string().min(1),
  message: z.string().min(1),
  type: z.enum(["info", "success", "warning", "exam"]).default("info")
});

const markReadSchema = z.object({
  notificationIds: z.array(z.string().min(1)).min(1)
});

// Helpers
function toNotificationResponse(notification: {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  readAt: Date | null;
  createdAt: Date;
}) {
  return {
    id: notification.id,
    userId: notification.userId,
    title: notification.title,
    message: notification.message,
    type: notification.type,
    read: notification.readAt !== null,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.createdAt.toISOString()
  };
}

// Routes
app.get("/notifications/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId as string;
    const unreadOnly = request.query.unread === "true";

    const where: Record<string, unknown> = { userId };
    if (unreadOnly) {
      where.readAt = null;
    }

    const notifications = await prisma.notification.findMany({
      where: where as { userId: string; readAt?: Date | null },
      orderBy: { createdAt: "desc" },
      take: 50
    });

    const unreadCount = await prisma.notification.count({
      where: { userId, readAt: null }
    });

    return response.json({
      notifications: notifications.map(toNotificationResponse),
      unreadCount
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/send", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = sendNotificationSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userId, title, message, type } = parsed.data;

    // Vérifier que l'utilisateur existe
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true }
    });

    if (!user) {
      return response.status(404).json({ message: "User not found" });
    }

    // Créer la notification en base
    const notification = await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type
      }
    });

    // Envoyer un email si configuré
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      try {
        await sendEmail(user.email, title, message);
      } catch (emailError) {
        console.error("Failed to send email notification:", emailError);
        // On ne bloque pas la réponse si l'email échoue
      }
    }

    return response.status(201).json({
      notification: toNotificationResponse(notification),
      emailSent: !!process.env.SMTP_HOST
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/send-bulk", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = sendBulkSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { userIds, title, message, type } = parsed.data;

    // Créer les notifications en masse
    const notifications = await prisma.notification.createMany({
      data: userIds.map((userId) => ({
        userId,
        title,
        message,
        type
      }))
    });

    return response.status(201).json({
      count: notifications.count,
      message: `Notifications envoyées à ${notifications.count} utilisateurs`
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/mark-read", async (request: Request, response: Response, next: NextFunction) => {
  const parsed = markReadSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  try {
    const { notificationIds } = parsed.data;

    const result = await prisma.notification.updateMany({
      where: {
        id: { in: notificationIds },
        readAt: null
      },
      data: {
        readAt: new Date()
      }
    });

    return response.json({
      count: result.count,
      message: `${result.count} notifications marquées comme lues`
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/mark-all-read/:userId", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const userId = request.params.userId as string;

    const result = await prisma.notification.updateMany({
      where: {
        userId,
        readAt: null
      },
      data: {
        readAt: new Date()
      }
    });

    return response.json({
      count: result.count,
      message: `${result.count} notifications marquées comme lues`
    });
  } catch (error) {
    return next(error);
  }
});

app.delete("/notifications/:id", async (request: Request, response: Response, next: NextFunction) => {
  try {
    const id = request.params.id as string;

    const notification = await prisma.notification.findUnique({
      where: { id }
    });

    if (!notification) {
      return response.status(404).json({ message: "Notification not found" });
    }

    await prisma.notification.delete({
      where: { id }
    });

    return response.json({ message: "Notification deleted" });
  } catch (error) {
    return next(error);
  }
});

// Fonction utilitaire pour envoyer un email
async function sendEmail(to: string, subject: string, text: string): Promise<void> {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT ?? "587", 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpHost || !smtpUser || !smtpPass) {
    console.warn("SMTP not configured, skipping email send");
    return;
  }

  // Utilisation de l'API fetch pour appeler un service SMTP (SendGrid, Mailgun, etc.)
  // ou on peut utiliser nodemailer si installé
  // Pour l'instant, on logge simplement
  console.log(`[EMAIL] To: ${to}, Subject: ${subject}, Body: ${text.substring(0, 100)}...`);

  // Si un webhook SMTP est configuré
  if (process.env.SMTP_WEBHOOK_URL) {
    await fetch(process.env.SMTP_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, subject, text, html: text.replace(/\n/g, "<br>") })
    });
  }
}

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  console.error(error);
  response.status(500).json({ message: "Internal server error" });
});

app.listen(port, () => {
  console.log(`notification-service listening on ${port}`);
});