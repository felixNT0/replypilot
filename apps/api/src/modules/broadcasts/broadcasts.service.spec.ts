import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuditService } from "../../common/audit/audit.service";
import { PrismaService } from '../../common/prisma/prisma.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { BillingService } from "../billing/billing.service";
import { BroadcastsService } from './broadcasts.service';

jest.mock('../whatsapp/whatsapp.service', () => ({
  WhatsAppService: class {},
}));

describe('BroadcastsService', () => {
  let service: BroadcastsService;

  const mockBilling = { getPlanLimits: jest.fn() };
  const mockPrisma = {
    broadcast: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      delete: jest.fn(),
      count: jest.fn(),
    },
    businessMember: {
      findUnique: jest.fn(),
    },
    whatsAppAccount: {
      findFirst: jest.fn(),
    },
    contact: {
      findMany: jest.fn(),
    },
    conversation: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    message: {
      create: jest.fn(),
    },
  };

  const mockWhatsAppService = {
    sendTextMessage: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BroadcastsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: WhatsAppService,
          useValue: mockWhatsAppService,
        },
        {
          provide: AuditService,
          useValue: { log: jest.fn() },
        },
        {
          provide: BillingService,
          useValue: mockBilling,
        },
      ],
    }).compile();

    service = module.get<BroadcastsService>(BroadcastsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockBilling.getPlanLimits.mockResolvedValue(null);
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
    const businessId = 'business-123';
    const userId = 'user-123';
    const broadcastId = 'broadcast-123';
    const mockMembership = { id: 'member-123', role: 'OWNER' };

    it('should throw BadRequestException when no WhatsApp account is configured', async () => {
      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.broadcast.findFirst.mockResolvedValue({
        id: broadcastId,
        status: 'DRAFT',
        audience: 'all',
      });
      mockPrisma.whatsAppAccount.findFirst.mockResolvedValue(null);

      await expect(service.send(broadcastId, businessId, userId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when broadcast is already sent', async () => {
      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.broadcast.findFirst.mockResolvedValue({
        id: broadcastId,
        status: 'SENT',
        audience: 'all',
      });

      await expect(service.send(broadcastId, businessId, userId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should start delivery and resolve audience contacts', async () => {
      const mockBroadcast = {
        id: broadcastId,
        businessId,
        status: 'DRAFT',
        audience: 'all',
        message: 'Hello!',
      };
      const mockAccount = {
        phoneNumberId: 'pn-1',
        accessToken: 'token',
        apiVersion: 'v20.0',
      };
      const mockContacts = [
        { id: 'c1', whatsappNumber: '123' },
        { id: 'c2', whatsappNumber: '456' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.broadcast.findFirst.mockResolvedValue(mockBroadcast);
      mockPrisma.whatsAppAccount.findFirst.mockResolvedValue(mockAccount);
      mockPrisma.contact.findMany.mockResolvedValue(mockContacts);
      mockPrisma.broadcast.update.mockResolvedValue({});
      mockPrisma.broadcast.findUniqueOrThrow.mockResolvedValue(mockBroadcast);
      mockPrisma.conversation.findFirst.mockResolvedValue({
        id: 'conv-1',
        status: 'OPEN',
      });
      mockPrisma.message.create.mockResolvedValue({});
      mockPrisma.conversation.update.mockResolvedValue({});
      mockWhatsAppService.sendTextMessage.mockResolvedValue({
        messages: [{ id: 'wamid.1' }],
      });

      const result = await service.send(broadcastId, businessId, userId);

      expect(result.totalRecipients).toBe(2);
      expect(mockPrisma.broadcast.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'SENDING' }),
        }),
      );

      // Delivery runs asynchronously with per-recipient throttling
      await new Promise((resolve) => setTimeout(resolve, 600));
      expect(mockWhatsAppService.sendTextMessage).toHaveBeenCalledTimes(2);
      expect(mockPrisma.broadcast.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: 'SENT',
            deliveredCount: 2,
            failedCount: 0,
          }),
        }),
      );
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

  describe("plan limits", () => {
    it("blocks send when monthly broadcast quota is reached", async () => {
      mockPrisma.businessMember.findUnique.mockResolvedValue({
        id: "member-123",
        role: "OWNER",
      });
      mockPrisma.broadcast.findFirst.mockResolvedValue({
        id: "broadcast-123",
        businessId: "business-123",
        status: "DRAFT",
        audience: "all",
      });
      mockBilling.getPlanLimits.mockResolvedValue({
        displayName: "Free",
        maxBroadcastsPerMonth: 5,
      });
      mockPrisma.broadcast.count.mockResolvedValue(5);

      await expect(
        service.send("broadcast-123", "business-123", "user-123"),
      ).rejects.toThrow(ForbiddenException);
    });

    it("allows send when under quota", async () => {
      const mockBroadcast = {
        id: "broadcast-123",
        businessId: "business-123",
        status: "DRAFT",
        audience: "all",
        message: "Hi",
      };
      mockPrisma.businessMember.findUnique.mockResolvedValue({
        id: "member-123",
        role: "OWNER",
      });
      mockPrisma.broadcast.findFirst.mockResolvedValue(mockBroadcast);
      mockPrisma.whatsAppAccount.findFirst.mockResolvedValue({
        phoneNumberId: "pn-1",
        accessToken: "t",
        apiVersion: "v20.0",
      });
      mockPrisma.contact.findMany.mockResolvedValue([]);
      mockBilling.getPlanLimits.mockResolvedValue({
        displayName: "Pro",
        maxBroadcastsPerMonth: 100,
      });
      mockPrisma.broadcast.count.mockResolvedValue(3);
      mockPrisma.broadcast.update.mockResolvedValue({});
      mockPrisma.broadcast.findUniqueOrThrow.mockResolvedValue(mockBroadcast);
      mockPrisma.broadcast.updateMany.mockResolvedValue({ count: 1 });

      // no recipients -> BadRequestException from startDelivery, NOT Forbidden
      await expect(
        service.send("broadcast-123", "business-123", "user-123"),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
