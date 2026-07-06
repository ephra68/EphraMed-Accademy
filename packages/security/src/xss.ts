import sanitizeHtml from "sanitize-html";
import { Request, Response, NextFunction } from "express";
import { logger } from "./logger.js";

// Configuration de sanitization pour XSS
const sanitizeOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    "b", "i", "em", "strong", "a", "p", "br", "ul", "ol", "li",
    "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "code", "pre"
  ],
  allowedAttributes: {
    "a": ["href", "title", "target"],
    "p": ["class"]
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: {},
  allowedSchemesAppliedToAttributes: ["href", "src"],
  allowProtocolRelative: false,
  allowedIframeHostnames: [],
  allowVulnerableTags: false,
  enforceHtmlEntities: true,
  keepFilteringHrefTarget: true,
  nonTextTags: ["style", "script", "iframe", "textarea", "title", "noscript"]
};

export function sanitizeInput(input: unknown): unknown {
  if (typeof input === "string") {
    return sanitizeHtml(input, sanitizeOptions);
  }

  if (Array.isArray(input)) {
    return input.map(sanitizeInput);
  }

  if (input && typeof input === "object" && !Buffer.isBuffer(input)) {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      sanitized[key] = sanitizeInput(value);
    }
    return sanitized;
  }

  return input;
}

export function xssProtection(request: Request, _response: Response, next: NextFunction) {
  try {
    if (request.body) {
      request.body = sanitizeInput(request.body);
    }

    if (request.query) {
      request.query = sanitizeInput(request.query);
    }

    next();
  } catch (error) {
    logger.logError(error as Error, {
      ip: request.ip,
      method: request.method,
      url: request.url
    });

    next();
  }
}

export function sanitizeHtmlContent(html: string): string {
  return sanitizeHtml(html, sanitizeOptions);
}