import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { DataRequestStatus, DataRequestType } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { AuditService } from "../../common/audit/audit.service";
import { CreateDataRequestDto } from "./dto/create-data-request.dto";
import { UpdateDataRequestDto } from "./dto/update-data-request.dto";
import { verifyBusinessAccess } from "../../common/access/business-access";

@Injectable()
export class DataRequestsService {
  private readonly logger = new Logger(DataRequestsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(businessId: string, userId: string, dto: CreateDataRequestDto) {
    this.audit.log({
      userId,
      businessId,
      action: "data_request.created",
      resource: "DataRequest",
      metadata: { type: dto.type },
    });
    await this.verifyBusinessAccess(businessId, userId);

    const request = await this.prisma.dataRequest.create({
      data: {
        businessId,
        type: dto.type as DataRequestType,
        contactId: dto.contactId,
        contactName: dto.contactName,
        status: "PENDING",
        requestedAt: new Date(),
      },
    });

    this.logger.log(`Data request created: ${request.id} for business: ${businessId}`);
    return request;
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.dataRequest.findMany({
      where: { businessId },
      orderBy: { requestedAt: "desc" },
    });
  }

  async findById(requestId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const request = await this.prisma.dataRequest.findFirst({
      where: { id: requestId, businessId },
    });

    if (!request) {
      throw new NotFoundException("Data request not found");
    }

    return request;
  }

  async update(requestId: string, businessId: string, userId: string, dto: UpdateDataRequestDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const request = await this.prisma.dataRequest.update({
      where: { id: requestId },
      data: {
        ...(dto.status !== undefined && {
          status: dto.status as DataRequestStatus,
        }),
        ...(dto.completedAt !== undefined && {
          completedAt: new Date(dto.completedAt),
        }),
      },
    });

    this.logger.log(`Data request updated: ${requestId}`);
    return request;
  }

  async delete(requestId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.dataRequest.delete({
      where: { id: requestId },
    });

    this.logger.log(`Data request deleted: ${requestId}`);
    return { message: "Data request deleted successfully" };
  }

  async process(requestId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const request = await this.prisma.dataRequest.findFirst({
      where: { id: requestId, businessId },
    });

    if (!request) {
      throw new NotFoundException("Data request not found");
    }

    // Update status to PROCESSING
    await this.prisma.dataRequest.update({
      where: { id: requestId },
      data: { status: "PROCESSING" },
    });

    // Simulate processing
    setTimeout(async () => {
      await this.prisma.dataRequest.update({
        where: { id: requestId },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
        },
      });

      this.logger.log(`Data request processed: ${requestId}`);
    }, 2000);

    return { message: "Data request processing started" };
  }

  private async verifyBusinessAccess(businessId: string, userId: string) {
    return verifyBusinessAccess(this.prisma, businessId, userId);
  }
}
