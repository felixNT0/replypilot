import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export interface AuditEntry {
  userId?: string;
  businessId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Fire-and-forget audit write — never blocks or fails the request. */
  log(entry: AuditEntry): void {
    this.prisma.auditLog
      .create({ data: entry as never })
      .catch((error) =>
        this.logger.error(`Failed to write audit log: ${error.message}`),
      );
  }
}
