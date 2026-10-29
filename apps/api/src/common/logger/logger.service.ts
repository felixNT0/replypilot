import { Injectable, LoggerService, Scope } from "@nestjs/common";
import * as winston from "winston";

@Injectable({ scope: Scope.TRANSIENT })
export class Logger implements LoggerService {
  private readonly logger: winston.Logger;

  constructor() {
    const isDevelopment = process.env.NODE_ENV === "development";
    const isProduction = process.env.NODE_ENV === "production";
    const logLevel = process.env.LOG_LEVEL || (isProduction ? "error" : "info");
    const logQueries = process.env.LOG_QUERIES === "true";

    const transports: winston.transport[] = [
      new winston.transports.Console({
        stderrLevels: ["error"],
      }),
    ];

    // Add file logging for production
    if (isProduction) {
      const logDir = process.env.LOG_DIR || "./logs";

      // Combined logs (all levels)
      transports.push(
        new winston.transports.File({
          filename: `${logDir}/combined.log`,
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.errors({ stack: true }),
            winston.format.json(),
          ),
        }),
      );

      // Error logs only
      transports.push(
        new winston.transports.File({
          filename: `${logDir}/error.log`,
          level: "error",
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.errors({ stack: true }),
            winston.format.json(),
          ),
        }),
      );
    }

    this.logger = winston.createLogger({
      level: logLevel,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        isDevelopment
          ? winston.format.combine(
              winston.format.colorize(),
              winston.format.printf(
                ({ timestamp, level, message, context, stack }) => {
                  return `${timestamp} [${context || "App"}] ${level}: ${message}${stack ? "\n" + stack : ""}`;
                },
              ),
            )
          : winston.format.json(),
      ),
      transports,
    });

    // Log database queries only in development if enabled
    if (isDevelopment && logQueries) {
      this.logger.info("Query logging enabled");
    }
  }

  log(message: any, context?: string) {
    this.logger.info(message, { context });
  }

  error(message: any, trace?: string, context?: string) {
    this.logger.error(message, { context, trace });
  }

  warn(message: any, context?: string) {
    this.logger.warn(message, { context });
  }

  debug(message: any, context?: string) {
    this.logger.debug(message, { context });
  }

  verbose(message: any, context?: string) {
    this.logger.verbose(message, { context });
  }
}
