import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { BroadcastsService } from './broadcasts.service';

describe('BroadcastsService', () => {
  let service: BroadcastsService;
  let prisma: PrismaService;

  const mockPrisma = {
    broadcast: {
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
        BroadcastsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<BroadcastsService>(BroadcastsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a broadcast successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        name: 'Holiday Sale',
        message: 'Big sale this weekend!',
        audience: 'all',
        scheduledAt: '2024-01-20T09:00:00Z',
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockBroadcast = {
        id: 'broadcast-123',
        ...dto,
        businessId,
        status: 'DRAFT',
        totalRecipients: 0,
        deliveredCount: 0,
        failedCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.broadcast.create.mockResolvedValue(mockBroadcast);

      const result = await service.create(businessId, userId, dto);

      expect(result).toEqual(mockBroadcast);
    });

    it('should throw NotFoundException if user does not have access', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { name: 'Sale', message: 'Sale!' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(null);

      await expect(service.create(businessId, userId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByBusiness', () => {
    it('should return all broadcasts for a business', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockBroadcasts = [
        { id: 'broadcast-1', name: 'Sale 1' },
        { id: 'broadcast-2', name: 'Sale 2' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.broadcast.findMany.mockResolvedValue(mockBroadcasts);

      const result = await service.findByBusiness(businessId, userId);

      expect(result).toEqual(mockBroadcasts);
    });
  });

  describe('send', () => {
    it('should send a broadcast', async () => {
      const broadcastId = 'broadcast-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockBroadcast = { id: broadcastId, status: 'DRAFT' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.broadcast.findFirst.mockResolvedValue(mockBroadcast);
      mockPrisma.broadcast.update.mockResolvedValue({ ...mockBroadcast, status: 'SENDING' });

      const result = await service.send(broadcastId, businessId, userId);

      expect(result).toBeDefined();
    });
  });

  describe('delete', () => {
    it('should delete a broadcast', async () => {
      const broadcastId = 'broadcast-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.broadcast.delete.mockResolvedValue({});

      const result = await service.delete(broadcastId, businessId, userId);

      expect(result).toEqual({ message: 'Broadcast deleted successfully' });
    });
  });
});
