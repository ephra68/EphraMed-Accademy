import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export type UserRole = "student" | "teacher" | "admin";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

function readSecret(): string {
  const value = process.env.JWT_ACCESS_SECRET;
  if (!value) {
    throw new Error("JWT_ACCESS_SECRET is required");
  }
  return value;
}

/**
 * Middleware qui vérifie le token JWT et injecte l'utilisateur dans la requête.
 */
export function authenticate(
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction
): void {
  const authorization = request.header("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    response.status(401).json({ message: "Missing bearer token" });
    return;
  }

  try {
    const decoded = jwt.verify(token, readSecret());

    if (typeof decoded === "string") {
      response.status(401).json({ message: "Invalid token payload" });
      return;
    }

    request.user = {
      id: decoded.sub as string,
      email: decoded.email as string,
      role: decoded.role as UserRole
    };

    next();
  } catch {
    response.status(401).json({ message: "Invalid or expired token" });
  }
}

/**
 * Middleware qui vérifie que l'utilisateur a un rôle spécifique.
 * Doit être utilisé APRÈS le middleware `authenticate`.
 */
export function requireRole(...roles: UserRole[]) {
  return (request: AuthenticatedRequest, response: Response, next: NextFunction): void => {
    if (!request.user) {
      response.status(401).json({ message: "Authentication required" });
      return;
    }

    if (!roles.includes(request.user.role)) {
      response.status(403).json({
        message: `Access denied. Required roles: ${roles.join(", ")}`
      });
      return;
    }

    next();
  };
}

/**
 * Middleware optionnel : si un token est présent, on l'utilise,
 * sinon on continue sans authentification.
 */
export function optionalAuth(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction
): void {
  const authorization = request.header("authorization");
  const [scheme, token] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, readSecret());

    if (typeof decoded !== "string") {
      request.user = {
        id: decoded.sub as string,
        email: decoded.email as string,
        role: decoded.role as UserRole
      };
    }
  } catch {
    // Token invalide, on continue sans utilisateur
  }

  next();
}