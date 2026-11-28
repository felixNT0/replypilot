import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AutoRepliesService } from './auto-replies.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('AutoRepliesService', () => {
  let service: AutoRepliesService;
  let prisma: PrismaService;

  const mockPrisma = {
    autoReply: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    businessMember: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AutoRepliesService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<AutoRepliesService>(AutoRepliesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an auto-reply successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        keyword: 'hello',
        response: 'Hi there! How can I help you?',
        matchType: 'contains',
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockAutoReply = {
        id: 'reply-123',
        ...dto,
        businessId,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.autoReply.create.mockResolvedValue(mockAutoReply);

      const result = await service.create(businessId, userId, dto);

      expect(result).toEqual(mockAutoReply);
      expect(mockPrisma.autoReply.create).toHaveBeenCalledWith({
        data: {
          businessId,
          keyword: dto.keyword,
          response: dto.response,
          matchType: dto.matchType,
          isActive: true,
        },
      });
    });

    it('should throw NotFoundException if user does not have access', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { keyword: 'hello', response: 'Hi!' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(null);

      await expect(service.create(businessId, userId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByBusiness', () => {
    it('should return all auto-replies for a business', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockReplies = [
        { id: 'reply-1', keyword: 'hello' },
        { id: 'reply-2', keyword: 'price' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.autoReply.findMany.mockResolvedValue(mockReplies);

      const result = await service.findByBusiness(businessId, userId);

      expect(result).toEqual(mockReplies);
    });
  });

  describe('update', () => {
    it('should update an auto-reply', async () => {
      const replyId = 'reply-123';
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { isActive: false };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockReply = { id: replyId, isActive: false };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.autoReply.update.mockResolvedValue(mockReply);

      const result = await service.update(replyId, businessId, userId, dto);

      expect(result).toEqual(mockReply);
    });
  });

  describe('delete', () => {
    it('should delete an auto-reply', async () => {
      const replyId = 'reply-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.autoReply.delete.mockResolvedValue({});

      const result = await service.delete(replyId, businessId, userId);

      expect(result).toEqual({ message: 'Auto-reply deleted successfully' });
    });
  });
});
