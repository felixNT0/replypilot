import { NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { PrismaService } from "../../common/prisma/prisma.service";
import { AuditService } from "../../common/audit/audit.service";
import { BusinessesService } from "./businesses.service";

describe("BusinessesService", () => {
  let service: BusinessesService;

  const mockPrisma = {
    business: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    businessMember: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessesService,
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

    service = module.get<BusinessesService>(BusinessesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("create", () => {
    it("should create a new business with owner membership", async () => {
      const userId = "user-123";
      const dto = {
        name: "Test Business",
        description: "Test Description",
        industry: "Technology",
      };

      const mockBusiness = {
        id: "business-123",
        name: dto.name,
        description: dto.description,
        industry: dto.industry,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.business.create.mockResolvedValue(mockBusiness);

      const result = await service.create(userId, dto);

      expect(result).toEqual(mockBusiness);
      expect(mockPrisma.business.create).toHaveBeenCalledWith({
        data: {
          ...dto,
          members: {
            create: {
              userId,
              role: "OWNER",
            },
          },
        },
      });
    });
  });

  describe("getUserBusinesses", () => {
    it("should return all businesses for a user", async () => {
      const userId = "user-123";
      const mockMemberships = [
        {
          business: {
            id: "business-1",
            name: "Business 1",
            userId,
          },
        },
        {
          business: {
            id: "business-2",
            name: "Business 2",
            userId,
          },
        },
      ];

      mockPrisma.businessMember.findMany.mockResolvedValue(mockMemberships);

      const result = await service.getUserBusinesses(userId);

      expect(result).toEqual([mockMemberships[0].business, mockMemberships[1].business]);
      expect(mockPrisma.businessMember.findMany).toHaveBeenCalledWith({
        where: { userId },
        include: {
          business: true,
        },
      });
    });
  });

  describe("findById", () => {
    it("should return a business by ID when user has access", async () => {
      const businessId = "business-123";
      const userId = "user-123";
      const mockMembership = {
        userId,
        businessId,
        role: "OWNER",
      };

      const mockBusiness = {
        id: businessId,
        name: "Test Business",
        members: [mockMembership],
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.business.findUnique.mockResolvedValue(mockBusiness);

      const result = await service.findById(businessId, userId);

      expect(result).toEqual(mockBusiness);
      expect(mockPrisma.businessMember.findUnique).toHaveBeenCalledWith({
        where: {
          userId_businessId: {
            userId,
            businessId,
          },
        },
      });
    });

    it("should throw NotFoundException when user does not have access", async () => {
      const businessId = "business-123";
      const userId = "user-123";

      mockPrisma.businessMember.findUnique.mockResolvedValue(null);

      await expect(service.findById(businessId, userId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
