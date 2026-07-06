// Security package - Centralized security utilities for EphraMed-Academy
// Implements OWASP Top 10 protections

// Logger
export { logger, LogContext } from "./logger.js";

// Audit Logs
export {
  createAuditLog,
  getAuditLogs,
  AuditLogData
} from "./audit.js";

// CSRF Protection
export { csrfMiddleware, getCsrfToken } from "./csrf.js";

// XSS Protection
export {
  sanitizeInput,
  xssProtection,
  sanitizeHtmlContent
} from "./xss.js";

// Permission Validation (RBAC)
export {
  UserRole,
  AuthenticatedRequest,
  PERMISSIONS,
  hasPermission,
  requirePermission,
  requireRole,
  checkResourceOwnership
} from "./permissions.js";

// Rate Limiting
export {
  generalLimiter,
  authLimiter,
  userRateLimiter
} from "./rateLimiter.js";

// Upload Validation
export {
  validateFileUpload,
  validateBase64DataUri,
  uploadValidationMiddleware,
  DEFAULT_PDF_OPTIONS,
  DEFAULT_IMAGE_OPTIONS,
  FileValidationOptions,
  UploadValidationResult
} from "./uploadValidator.js";