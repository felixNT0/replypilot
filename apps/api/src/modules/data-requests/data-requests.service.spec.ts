import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from "../../common/audit/audit.service";
import { DataRequestsService } from './data-requests.service';

describe('DataRequestsService', () => {
  let service: DataRequestsService;

  const mockPrisma = {
    dataRequest: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    businessMember: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DataRequestsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: AuditService,
          useValue: { log: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<DataRequestsService>(DataRequestsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a data request successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        type: 'export',
        contactId: 'contact-123',
        contactName: 'John Doe',
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockRequest = {
        id: 'request-123',
        ...dto,
        businessId,
        status: 'PENDING',
        requestedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.dataRequest.create.mockResolvedValue(mockRequest);

      const result = await service.create(businessId, userId, dto);

      expect(result).toEqual(mockRequest);
    });

    it('should throw NotFoundException if user does not have access', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { type: 'export', contactId: 'contact-123', contactName: 'John Doe' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(null);

      await expect(service.create(businessId, userId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByBusiness', () => {
    it('should return all data requests for a business', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockRequests = [
        { id: 'request-1', type: 'export' },
        { id: 'request-2', type: 'delete' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.dataRequest.findMany.mockResolvedValue(mockRequests);

      const result = await service.findByBusiness(businessId, userId);

      expect(result).toEqual(mockRequests);
    });
  });

  describe('process', () => {
    it('should process a data request', async () => {
      const requestId = 'request-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockRequest = { id: requestId, status: 'PENDING' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.dataRequest.findFirst.mockResolvedValue(mockRequest);
      mockPrisma.dataRequest.update.mockResolvedValue({ ...mockRequest, status: 'PROCESSING' });

      const result = await service.process(requestId, businessId, userId);

      expect(result).toBeDefined();
    });
  });
});
