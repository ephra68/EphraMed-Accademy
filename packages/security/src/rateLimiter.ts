import { Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { logger } from "./logger.js";

// Rate limiter général pour l'API
export const generalLimiter = rateLimit({
  windowMs: 60_000, // 1 minute
  max: 120, // 120 requêtes par minute par IP
  message: {
    message: "Too many requests, please try again later",
    error: "RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (request: Request, _response: Response) => {
    logger.logSecurity("Rate limit exceeded", {
      ip: request.ip,
      method: request.method,
      url: request.url,
      userAgent: request.get("user-agent")
    });
  }
});

// Rate limiter strict pour les endpoints d'authentification
export const authLimiter = rateLimit({
  windowMs: 15 * 60_000, // 15 minutes
  max: 10, // 10 tentatives par IP
  message: {
    message: "Too many authentication attempts, please try again later",
    error: "AUTH_RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (request: Request, _response: Response) => {
    logger.logSecurity("Auth rate limit exceeded", {
      ip: request.ip,
      method: request.method,
      url: request.url,
      userAgent: request.get("user-agent")
    });
  }
});

// Rate limiter par utilisateur authentifié
const userLimits = new Map<string, { count: number; resetTime: number }>();

export const userRateLimiter = (request: Request, _response: Response, next: NextFunction) => {
  const userId = (request as Request & { user?: { id: string } }).user?.id;
  const ip = request.ip || "";

  if (!userId) {
    return next();
  }

  const key = `${userId}:${ip}`;
  const now = Date.now();
  const windowMs = 60_000; // 1 minute
  const maxRequests = 60; // 60 requêtes par minute par utilisateur

  const userLimit = userLimits.get(key);

  if (!userLimit || now > userLimit.resetTime) {
    userLimits.set(key, {
      count: 1,
      resetTime: now + windowMs
    });
    return next();
  }

  userLimit.count++;

  if (userLimit.count > maxRequests) {
    logger.logSecurity("User rate limit exceeded", {
      userId,
      ip,
      count: userLimit.count,
      method: request.method,
      url: request.url
    });

    return _response.status(429).json({
      message: "Too many requests, please try again later",
      error: "USER_RATE_LIMIT_EXCEEDED"
    });
  }

  next();
};

// Nettoyage périodique des limites expirées
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, limit] of userLimits.entries()) {
      if (now > limit.resetTime) {
        userLimits.delete(key);
      }
    }
  }, 5 * 60_000); // Toutes les 5 minutes
}
