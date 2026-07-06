import winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";

export interface LogContext {
  userId?: string;
  ip?: string;
  userAgent?: string;
  method?: string;
  url?: string;
  [key: string]: unknown;
}

class Logger {
  private logger: winston.Logger;

  constructor() {
    const logLevel = process.env.LOG_LEVEL || "info";

    this.logger = winston.createLogger({
      level: logLevel,
      format: winston.format.combine(
        winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
        winston.format.errors({ stack: true }),
        winston.format.splat(),
        winston.format.json()
      ),
      defaultMeta: { service: "backend" },
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
              const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : "";
              return `${timestamp} [${service}] ${level}: ${message} ${metaStr}`;
            })
          )
        }),
        new DailyRotateFile({
          filename: "logs/error-%DATE%.log",
          datePattern: "YYYY-MM-DD",
          zippedArchive: true,
          maxSize: "20m",
          maxFiles: "14d",
          level: "error"
        }),
        new DailyRotateFile({
          filename: "logs/combined-%DATE%.log",
          datePattern: "YYYY-MM-DD",
          zippedArchive: true,
          maxSize: "20m",
          maxFiles: "14d",
          level: "info"
        })
      ]
    });
  }

  logRequest(context: LogContext, message: string, level: "info" | "warn" | "error" = "info") {
    this.logger.log(level, message, context);
  }

  logError(error: Error, context: LogContext = {}) {
    this.logger.error(error.message, {
      ...context,
      stack: error.stack,
      name: error.name
    });
  }

  logSecurity(event: string, context: LogContext, level: "warn" | "error" = "warn") {
    this.logger.log(level, `SECURITY: ${event}`, {
      ...context,
      timestamp: new Date().toISOString()
    });
  }

  info(message: string, meta?: LogContext) {
    this.logger.info(message, meta);
  }

  warn(message: string, meta?: LogContext) {
    this.logger.warn(message, meta);
  }

  error(message: string, error?: Error, meta?: LogContext) {
    this.logger.error(message, {
      ...meta,
      error: error ? { message: error.message, stack: error.stack } : undefined
    });
  }

  debug(message: string, meta?: LogContext) {
    this.logger.debug(message, meta);
  }
}

export const logger = new Logger();