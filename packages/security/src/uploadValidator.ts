import { Request, Response, NextFunction } from "express";
import { logger } from "./logger.js";

export interface FileValidationOptions {
  maxSizeMB: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  scanForMalware?: boolean;
}

export const DEFAULT_PDF_OPTIONS: FileValidationOptions = {
  maxSizeMB: 10,
  allowedMimeTypes: ["application/pdf"],
  allowedExtensions: [".pdf"],
  scanForMalware: true
};

export const DEFAULT_IMAGE_OPTIONS: FileValidationOptions = {
  maxSizeMB: 5,
  allowedMimeTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
  allowedExtensions: [".jpg", ".jpeg", ".png", ".gif", ".webp"],
  scanForMalware: false
};

export interface UploadValidationResult {
  isValid: boolean;
  error?: string;
  sanitizedFileName?: string;
  detectedMimeType?: string;
  fileSize?: number;
}

export function validateFileUpload(
  file: Express.Multer.File | undefined,
  options: FileValidationOptions
): UploadValidationResult {
  if (!file) {
    return {
      isValid: false,
      error: "No file provided"
    };
  }

  const maxSizeBytes = options.maxSizeMB * 1024 * 1024;

  // Validate file size
  if (file.size > maxSizeBytes) {
    logger.logSecurity("File upload rejected - size exceeded", {
      fileName: file.originalname,
      fileSize: file.size,
      maxSize: maxSizeBytes,
      mimeType: file.mimetype
    });

    return {
      isValid: false,
      error: `File size exceeds maximum of ${options.maxSizeMB}MB`,
      detectedMimeType: file.mimetype,
      fileSize: file.size
    };
  }

  // Validate MIME type
  if (!options.allowedMimeTypes.includes(file.mimetype)) {
    logger.logSecurity("File upload rejected - invalid MIME type", {
      fileName: file.originalname,
      mimeType: file.mimetype,
      allowedTypes: options.allowedMimeTypes
    });

    return {
      isValid: false,
      error: `File type ${file.mimetype} is not allowed`,
      detectedMimeType: file.mimetype,
      fileSize: file.size
    };
  }

  // Validate file extension
  const extension = file.originalname.toLowerCase().match(/\.[^.]+$/)?.[0] || "";
  if (!options.allowedExtensions.includes(extension)) {
    logger.logSecurity("File upload rejected - invalid extension", {
      fileName: file.originalname,
      extension,
      allowedExtensions: options.allowedExtensions
    });

    return {
      isValid: false,
      error: `File extension ${extension} is not allowed`,
      detectedMimeType: file.mimetype,
      fileSize: file.size
    };
  }

  // Sanitize file name
  const sanitizedFileName = file.originalname
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, "_")
    .substring(0, 255);

  logger.logRequest(
    {
      fileName: file.originalname,
      sanitizedFileName,
      mimeType: file.mimetype,
      fileSize: file.size
    },
    "File upload validated successfully",
    "info"
  );

  return {
    isValid: true,
    sanitizedFileName,
    detectedMimeType: file.mimetype,
    fileSize: file.size
  };
}

export function validateBase64DataUri(dataUri: string, expectedMimeType: string): boolean {
  const base64Pattern = /^data:([a-zA-Z0-9\/+\-\.]+);base64,/;
  const match = dataUri.match(base64Pattern);

  if (!match) {
    return false;
  }

  const mimeType = match[1];
  return mimeType === expectedMimeType;
}

export function uploadValidationMiddleware(options: FileValidationOptions = DEFAULT_PDF_OPTIONS) {
  return (request: Request, response: Response, next: NextFunction) => {
    // For multipart/form-data requests
    if (request.file || request.files) {
      const file = request.file || (request.files as Express.Multer.File[])?.[0];
      const validation = validateFileUpload(file, options);

      if (!validation.isValid) {
        return response.status(400).json({
          message: validation.error,
          error: "FILE_VALIDATION_FAILED"
        });
      }
    }

    // For base64 encoded files in JSON body
    if (request.body && typeof request.body === "object") {
      const body = request.body as Record<string, unknown>;
      if (body.pdfData && typeof body.pdfData === "string") {
        const isValidPdf = validateBase64DataUri(body.pdfData, "application/pdf");
        if (!isValidPdf) {
          logger.logSecurity("Base64 PDF validation failed", {
            url: request.url,
            method: request.method
          });

          return response.status(400).json({
            message: "Invalid PDF data format",
            error: "INVALID_BASE64_PDF"
          });
        }
      }
    }

    next();
  };
}