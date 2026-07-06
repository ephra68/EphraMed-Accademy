import { Request, Response, NextFunction } from "express";
import { logger } from "./logger.js";

export type UserRole = "student" | "teacher" | "admin";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: UserRole;
  };
}

export const PERMISSIONS = {
  // Course permissions
  CREATE_COURSE: ["teacher", "admin"],
  UPDATE_COURSE: ["teacher", "admin"],
  DELETE_COURSE: ["admin"],
  VIEW_COURSE: ["student", "teacher", "admin"],

  // Quiz permissions
  CREATE_QUIZ: ["teacher", "admin"],
  UPDATE_QUIZ: ["teacher", "admin"],
  DELETE_QUIZ: ["admin"],
  VIEW_QUIZ: ["student", "teacher", "admin"],
  SUBMIT_QUIZ: ["student", "teacher", "admin"],

  // User permissions
  VIEW_USERS: ["admin"],
  UPDATE_USER: ["admin"],
  DELETE_USER: ["admin"],

  // Admin permissions
  MANAGE_ADMIN: ["admin"]
} as const;

export function hasPermission(userRole: UserRole, permission: readonly string[]): boolean {
  return permission.includes(userRole);
}

export function requirePermission(permission: readonly string[]) {
  return (request: AuthenticatedRequest, response: Response, next: NextFunction) => {
    if (!request.user) {
      logger.logSecurity("Unauthorized access attempt - no user", {
        ip: request.ip,
        method: request.method,
        url: request.url
      });

      return response.status(401).json({
        message: "Authentication required",
        error: "UNAUTHORIZED"
      });
    }

    if (!hasPermission(request.user.role, permission)) {
      logger.logSecurity("Forbidden access attempt - insufficient permissions", {
        userId: request.user.id,
        userRole: request.user.role,
        requiredPermission: permission[0],
        ip: request.ip,
        method: request.method,
        url: request.url
      });

      return response.status(403).json({
        message: "Insufficient permissions",
        error: "FORBIDDEN",
        requiredRole: permission[0]
      });
    }

    next();
  };
}

export function requireRole(allowedRoles: UserRole[]) {
  return (request: AuthenticatedRequest, response: Response, next: NextFunction) => {
    if (!request.user) {
      logger.logSecurity("Unauthorized access attempt - no user", {
        ip: request.ip,
        method: request.method,
        url: request.url
      });

      return response.status(401).json({
        message: "Authentication required",
        error: "UNAUTHORIZED"
      });
    }

    if (!allowedRoles.includes(request.user.role)) {
      logger.logSecurity("Forbidden access attempt - wrong role", {
        userId: request.user.id,
        userRole: request.user.role,
        allowedRoles,
        ip: request.ip,
        method: request.method,
        url: request.url
      });

      return response.status(403).json({
        message: "Access denied for your role",
        error: "FORBIDDEN",
        requiredRoles: allowedRoles
      });
    }

    next();
  };
}

export function checkResourceOwnership(
  resourceUserIdField: string = "userId"
) {
  return (request: AuthenticatedRequest, response: Response, next: NextFunction) => {
    if (!request.user) {
      return response.status(401).json({
        message: "Authentication required",
        error: "UNAUTHORIZED"
      });
    }

    // Admins can access everything
    if (request.user.role === "admin") {
      return next();
    }

    // Check if user owns the resource
    const resourceUserId = request.params[resourceUserIdField];
    if (resourceUserId && resourceUserId !== request.user.id) {
      logger.logSecurity("Access denied - not resource owner", {
        userId: request.user.id,
        resourceUserId,
        ip: request.ip,
        method: request.method,
        url: request.url
      });

      return response.status(403).json({
        message: "You can only access your own resources",
        error: "FORBIDDEN"
      });
    }

    next();
  };
}