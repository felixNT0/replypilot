import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Request, Response } from "express";

/**
 * Maps Prisma client errors to appropriate HTTP responses.
 * Must be registered BEFORE AllExceptionsFilter so Prisma errors
 * are handled here instead of becoming generic 500s.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = "Database error";

    switch (exception.code) {
      case "P2002": {
        status = HttpStatus.CONFLICT;
        const target = (exception.meta?.target as string[]) || [];
        message = `Duplicate value: ${target.join(", ") || "unique field"} already exists`;
        break;
      }
      case "P2025": {
        status = HttpStatus.NOT_FOUND;
        message = "Record not found";
        break;
      }
      case "P2003": {
        status = HttpStatus.BAD_REQUEST;
        message = "Referenced record does not exist";
        break;
      }
      case "P2000": {
        status = HttpStatus.BAD_REQUEST;
        message = "Value too long for column";
        break;
      }
      default:
        break;
    }

    this.logger.warn(
      `${request.method} ${request.url} - Prisma ${exception.code} - ${message}`,
    );

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      code: exception.code,
    });
  }
}
