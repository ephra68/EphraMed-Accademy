import cors from "cors";
import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "@ephramed/database";
import { createHealthResponse, readPort } from "@ephramed/utilities";
import type { UserRole } from "@ephramed/database";
import {
  createRefreshToken,
  hashPassword,
  hashRefreshToken,
  invalidateUserRefreshTokens,
  signAccessToken,
  verifyAccessToken,
  verifyPassword
} from "./security.js";
import { authLimiter, createAuditLog } from "@ephramed/security";

export function createApp() {
  const app = express();
  const port = readPort(process.env.AUTH_SERVICE_PORT, 4001);

  // Security middleware
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  // Rate limiting
  app.use("/auth/login", authLimiter);
  app.use("/auth/register", authLimiter);
  app.use("/auth/refresh", authLimiter);

  // XSS Protection
  // Note: CSRF is skipped for API routes using Bearer tokens

  app.get("/health", (_request, response) => {
    response.json(createHealthResponse("auth-service"));
  });

  const registerSchema = z.object({
    email: z.string().email().transform((email) => email.toLowerCase()),
    password: z.string().min(8),
    role: z.enum(["student", "teacher", "admin"]).default("student")
  });

  const loginSchema = z.object({
    email: z.string().email().transform((email) => email.toLowerCase()),
    password: z.string().min(1)
  });

  const refreshSchema = z.object({
    refreshToken: z.string().min(1)
  });

  type AuthenticatedRequest = Request & {
    user?: {
      id: string;
      email: string;
      role: UserRole;
    };
  };

  function toPublicUser(user: {
    id: string;
    email: string;
    role: UserRole;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString()
    };
  }

  async function createTokenPair(user: {
    id: string;
    email: string;
    role: UserRole;
  }) {
    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role
    });
    const refreshToken = createRefreshToken();

    await prisma.refreshToken.create({
      data: {
        tokenHash: refreshToken.tokenHash,
        userId: user.id,
        expiresAt: refreshToken.expiresAt
      }
    });

    return {
      accessToken,
      refreshToken: refreshToken.token,
      refreshTokenExpiresAt: refreshToken.expiresAt.toISOString()
    };
  }

  function authenticate(request: AuthenticatedRequest, response: Response, next: NextFunction) {
    const authorization = request.header("authorization");
    const [scheme, token] = authorization?.split(" ") ?? [];

    if (scheme !== "Bearer" || !token) {
      return response.status(401).json({ message: "Missing bearer token" });
    }

    try {
      const payload = verifyAccessToken(token);
      request.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role
      };

      return next();
    } catch {
      return response.status(401).json({ message: "Invalid or expired token" });
    }
  }

  app.post("/register", async (request, response, next) => {
    const parsed = registerSchema.safeParse(request.body);

    if (!parsed.success) {
      await createAuditLog({
        action: "REGISTER_FAILED",
        resource: "user",
        ipAddress: request.ip,
        userAgent: request.get("user-agent"),
        method: request.method,
        url: request.url,
        success: false,
        errorMessage: "Validation failed"
      });
      return response.status(400).json({ errors: parsed.error.flatten() });
    }

    try {
      const existingUser = await prisma.user.findUnique({
        where: { email: parsed.data.email }
      });

      if (existingUser) {
        await createAuditLog({
          action: "REGISTER_FAILED",
          resource: "user",
          ipAddress: request.ip,
          userAgent: request.get("user-agent"),
          method: request.method,
          url: request.url,
          success: false,
          errorMessage: "Email already registered"
        });
        return response.status(409).json({ message: "Email already registered" });
      }

      const passwordHash = await hashPassword(parsed.data.password);
      const user = await prisma.user.create({
        data: {
          email: parsed.data.email,
          passwordHash,
          role: parsed.data.role
        }
      });
      const tokens = await createTokenPair(user);

      await createAuditLog({
        userId: user.id,
        action: "REGISTER_SUCCESS",
        resource: "user",
        resourceId: user.id,
        ipAddress: request.ip,
        userAgent: request.get("user-agent"),
        method: request.method,
        url: request.url,
        success: true
      });

      return response.status(201).json({
        user: toPublicUser(user),
        ...tokens
      });
    } catch (error) {
      await createAuditLog({
        action: "REGISTER_FAILED",
        resource: "user",
        ipAddress: request.ip,
        userAgent: request.get("user-agent"),
        method: request.method,
        url: request.url,
        success: false,
        errorMessage: error instanceof Error ? error.message : "Unknown error"
      });
      return next(error);
    }
  });

  app.post("/login", async (request, response, next) => {
    const parsed = loginSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ errors: parsed.error.flatten() });
    }

    try {
      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email }
      });

      if (!user) {
        return response.status(401).json({ message: "Invalid email or password" });
      }

      const passwordMatches = await verifyPassword(parsed.data.password, user.passwordHash);

      if (!passwordMatches) {
        return response.status(401).json({ message: "Invalid email or password" });
      }

      const tokens = await createTokenPair(user);

      return response.json({
        user: toPublicUser(user),
        ...tokens
      });
    } catch (error) {
      return next(error);
    }
  });

  app.post("/refresh", async (request, response, next) => {
    const parsed = refreshSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({ errors: parsed.error.flatten() });
    }

    try {
      const tokenHash = hashRefreshToken(parsed.data.refreshToken);
      const storedToken = await prisma.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true }
      });

      if (!storedToken || storedToken.revokedAt || storedToken.expiresAt <= new Date()) {
        return response.status(401).json({ message: "Invalid or expired refresh token" });
      }

      await prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date() }
      });

      const tokens = await createTokenPair(storedToken.user);

      return response.json({
        user: toPublicUser(storedToken.user),
        ...tokens
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/me", authenticate, async (request: AuthenticatedRequest, response, next) => {
    if (!request.user) {
      return response.status(401).json({ message: "Missing authenticated user" });
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id: request.user.id }
      });

      if (!user) {
        return response.status(404).json({ message: "User not found" });
      }

      return response.json({ user: toPublicUser(user) });
    } catch (error) {
      return next(error);
    }
  });

  app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    console.error(error);
    response.status(500).json({ message: "Internal server error" });
  });

  return app;
}

// Server startup only when run directly
if (process.env.NODE_ENV !== "test") {
  const app = createApp();
  const port = readPort(process.env.AUTH_SERVICE_PORT, 4001);
  app.listen(port, () => {
    console.log(`auth-service listening on ${port}`);
  });
}