import { Request, Response, NextFunction } from "express";
import csrf from "csurf";
import { logger } from "./logger.js";

const csrfProtection = csrf({ cookie: false });

export function csrfMiddleware(request: Request, response: Response, next: NextFunction) {
  // Skip CSRF for GET, HEAD, OPTIONS requests
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    return next();
  }

  // Skip CSRF for API routes that use Bearer token authentication
  const authorization = request.header("authorization");
  if (authorization?.startsWith("Bearer ")) {
    return next();
  }

  csrfProtection(request, response, (err) => {
    if (err) {
      logger.logSecurity("CSRF token validation failed", {
        ip: request.ip,
        method: request.method,
        url: request.url,
        userAgent: request.get("user-agent")
      });

      return response.status(403).json({
        message: "Invalid CSRF token",
        error: "CSRF_TOKEN_MISSING_OR_INVALID"
      });
    }

    next();
  });
}

export function getCsrfToken(request: Request): string {
  return (request as Request & { csrfToken?: string }).csrfToken || "";
}