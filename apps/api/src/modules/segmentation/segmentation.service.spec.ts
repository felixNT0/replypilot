import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { SegmentationService } from './segmentation.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('SegmentationService', () => {
  let service: SegmentationService;
  let prisma: PrismaService;

  const mockPrisma = {
    contactTag: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      delete: jest.fn(),
    },
    contactGroup: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      delete: jest.fn(),
    },
    businessMember: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SegmentationService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<SegmentationService>(SegmentationService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createTag', () => {
    it('should create a contact tag successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        name: 'VIP',
        color: '#FFD700',
        description: 'High-value customers',
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockTag = {
        id: 'tag-123',
        ...dto,
        businessId,
        createdAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.contactTag.create.mockResolvedValue(mockTag);

      const result = await service.createTag(businessId, userId, dto);

      expect(result).toEqual(mockTag);
    });

    it('should throw NotFoundException if user does not have access', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { name: 'VIP', color: '#FFD700' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(null);

      await expect(service.createTag(businessId, userId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getTags', () => {
    it('should return all tags for a business', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockTags = [
        { id: 'tag-1', name: 'VIP' },
        { id: 'tag-2', name: 'Lead' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.contactTag.findMany.mockResolvedValue(mockTags);

      const result = await service.getTags(businessId, userId);

      expect(result).toEqual(mockTags);
    });
  });

  describe('deleteTag', () => {
    it('should delete a tag', async () => {
      const tagId = 'tag-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.contactTag.delete.mockResolvedValue({});

      const result = await service.deleteTag(tagId, businessId, userId);

      expect(result).toEqual({ message: 'Tag deleted successfully' });
    });
  });

  describe('createGroup', () => {
    it('should create a contact group successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        name: 'New Customers',
        description: 'Customers who joined in last 30 days',
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockGroup = {
        id: 'group-123',
        ...dto,
        businessId,
        createdAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.contactGroup.create.mockResolvedValue(mockGroup);

      const result = await service.createGroup(businessId, userId, dto);

      expect(result).toEqual(mockGroup);
    });
  });

  describe('getGroups', () => {
    it('should return all groups for a business', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockGroups = [
        { id: 'group-1', name: 'New Customers' },
        { id: 'group-2', name: 'Returning Customers' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.contactGroup.findMany.mockResolvedValue(mockGroups);

      const result = await service.getGroups(businessId, userId);

      expect(result).toEqual(mockGroups);
    });
  });

  describe('deleteGroup', () => {
    it('should delete a group', async () => {
      const groupId = 'group-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.contactGroup.delete.mockResolvedValue({});

      const result = await service.deleteGroup(groupId, businessId, userId);

      expect(result).toEqual({ message: 'Group deleted successfully' });
    });
  });
});
