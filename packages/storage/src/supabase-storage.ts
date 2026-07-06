import { createClient } from "@supabase/supabase-js";
import { logger } from "@ephramed/security";

export interface StorageConfig {
  url: string;
  serviceRoleKey: string;
  bucketName: string;
  maxFileSizeMB: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
}

export interface UploadResult {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
  size?: number;
}

export interface DeleteResult {
  success: boolean;
  error?: string;
}

export class SupabaseStorageService {
  private client: ReturnType<typeof createClient>;
  private config: StorageConfig;

  constructor(config: StorageConfig) {
    this.config = config;
    this.client = createClient(config.url, config.serviceRoleKey);
  }

  /**
   * Initialize the storage bucket if it doesn't exist
   */
  async initializeBucket(): Promise<void> {
    try {
      const { data: buckets, error: listError } = await this.client.storage.listBuckets();

      if (listError) {
        throw new Error(`Failed to list buckets: ${listError.message}`);
      }

      const bucketExists = buckets.some((bucket) => bucket.name === this.config.bucketName);

      if (!bucketExists) {
        const { error: createError } = await this.client.storage.createBucket(
          this.config.bucketName,
          {
            public: true,
            allowedMimeTypes: this.config.allowedMimeTypes,
            fileSizeLimit: this.config.maxFileSizeMB * 1024 * 1024
          }
        );

        if (createError) {
          throw new Error(`Failed to create bucket: ${createError.message}`);
        }

        logger.info(`Storage bucket '${this.config.bucketName}' created successfully`);
      }
    } catch (error) {
      logger.logError(error as Error, {
        bucket: this.config.bucketName,
        action: "INITIALIZE_BUCKET"
      });
      throw error;
    }
  }

  /**
   * Upload a file to Supabase Storage
   */
  async uploadFile(
    file: Buffer | Uint8Array,
    fileName: string,
    contentType: string,
    folder?: string
  ): Promise<UploadResult> {
    try {
      // Validate file size
      const maxSizeBytes = this.config.maxFileSizeMB * 1024 * 1024;
      if (file.length > maxSizeBytes) {
        return {
          success: false,
          error: `File size exceeds maximum of ${this.config.maxFileSizeMB}MB`
        };
      }

      // Validate MIME type
      if (!this.config.allowedMimeTypes.includes(contentType)) {
        return {
          success: false,
          error: `File type ${contentType} is not allowed`
        };
      }

      // Validate extension
      const extension = fileName.toLowerCase().match(/\.[^.]+$/)?.[0] || "";
      if (!this.config.allowedExtensions.includes(extension)) {
        return {
          success: false,
          error: `File extension ${extension} is not allowed`
        };
      }

      // Sanitize file name
      const sanitizedFileName = this.sanitizeFileName(fileName);
      
      // Generate unique path
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 15);
      const filePath = folder 
        ? `${folder}/${timestamp}-${randomString}-${sanitizedFileName}`
        : `${timestamp}-${randomString}-${sanitizedFileName}`;

      // Upload to Supabase
      const { data, error } = await this.client.storage
        .from(this.config.bucketName)
        .upload(filePath, file, {
          contentType,
          upsert: false
        });

      if (error) {
        logger.logSecurity("File upload failed", {
          fileName: sanitizedFileName,
          contentType,
          error: error.message
        });

        return {
          success: false,
          error: `Upload failed: ${error.message}`
        };
      }

      // Get public URL
      const { data: { publicUrl } } = this.client.storage
        .from(this.config.bucketName)
        .getPublicUrl(data.path);

      logger.info("File uploaded successfully", {
        fileName: sanitizedFileName,
        path: data.path,
        size: file.length,
        contentType
      });

      return {
        success: true,
        url: publicUrl,
        path: data.path,
        size: file.length
      };
    } catch (error) {
      logger.logError(error as Error, {
        fileName,
        contentType,
        action: "UPLOAD_FILE"
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Upload a file from base64 data URI
   */
  async uploadBase64File(
    dataUri: string,
    fileName: string,
    folder?: string
  ): Promise<UploadResult> {
    try {
      // Parse data URI
      const match = dataUri.match(/^data:([a-zA-Z0-9\/+\-\.]+);base64,(.+)$/);
      if (!match) {
        return {
          success: false,
          error: "Invalid data URI format"
        };
      }

      const contentType = match[1];
      const base64Data = match[2];
      const buffer = Buffer.from(base64Data, "base64");

      return this.uploadFile(buffer, fileName, contentType, folder);
    } catch (error) {
      logger.logError(error as Error, {
        fileName,
        action: "UPLOAD_BASE64_FILE"
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Delete a file from Supabase Storage
   */
  async deleteFile(path: string): Promise<DeleteResult> {
    try {
      const { error } = await this.client.storage
        .from(this.config.bucketName)
        .remove([path]);

      if (error) {
        logger.logSecurity("File deletion failed", {
          path,
          error: error.message
        });

        return {
          success: false,
          error: `Deletion failed: ${error.message}`
        };
      }

      logger.info("File deleted successfully", { path });

      return {
        success: true
      };
    } catch (error) {
      logger.logError(error as Error, {
        path,
        action: "DELETE_FILE"
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Delete multiple files
   */
  async deleteFiles(paths: string[]): Promise<DeleteResult> {
    try {
      const { error } = await this.client.storage
        .from(this.config.bucketName)
        .remove(paths);

      if (error) {
        logger.logSecurity("Multiple files deletion failed", {
          paths,
          error: error.message
        });

        return {
          success: false,
          error: `Deletion failed: ${error.message}`
        };
      }

      logger.info("Multiple files deleted successfully", { count: paths.length });

      return {
        success: true
      };
    } catch (error) {
      logger.logError(error as Error, {
        paths,
        action: "DELETE_FILES"
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      };
    }
  }

  /**
   * Get public URL for a file
   */
  getPublicUrl(path: string): string {
    const { data } = this.client.storage
      .from(this.config.bucketName)
      .getPublicUrl(path);

    return data.publicUrl;
  }

  /**
   * Create a signed URL for temporary access (private files)
   */
  async createSignedUrl(path: string, expiresIn: number = 3600): Promise<string> {
    try {
      const { data, error } = await this.client.storage
        .from(this.config.bucketName)
        .createSignedUrl(path, expiresIn);

      if (error) {
        throw new Error(`Failed to create signed URL: ${error.message}`);
      }

      return data.signedUrl;
    } catch (error) {
      logger.logError(error as Error, {
        path,
        action: "CREATE_SIGNED_URL"
      });
      throw error;
    }
  }

  /**
   * Sanitize file name by removing dangerous characters
   */
  private sanitizeFileName(fileName: string): string {
    return fileName
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/\.{2,}/g, "_")
      .substring(0, 255);
  }

  /**
   * Extract file path from Supabase URL
   */
  extractPathFromUrl(url: string): string | null {
    try {
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split(`/${this.config.bucketName}/`);
      return pathParts[1] || null;
    } catch {
      return null;
    }
  }
}

/**
 * Create a Supabase storage service instance
 */
export function createStorageService(): SupabaseStorageService {
  const config: StorageConfig = {
    url: process.env.SUPABASE_URL || "",
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    bucketName: process.env.SUPABASE_BUCKET_NAME || "course-files",
    maxFileSizeMB: parseInt(process.env.STORAGE_MAX_FILE_SIZE_MB || "10"),
    allowedMimeTypes: process.env.STORAGE_ALLOWED_MIME_TYPES 
      ? process.env.STORAGE_ALLOWED_MIME_TYPES.split(",")
      : ["application/pdf"],
    allowedExtensions: process.env.STORAGE_ALLOWED_EXTENSIONS
      ? process.env.STORAGE_ALLOWED_EXTENSIONS.split(",")
      : [".pdf"]
  };

  if (!config.url || !config.serviceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
  }

  return new SupabaseStorageService(config);
}