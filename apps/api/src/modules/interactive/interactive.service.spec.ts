import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { InteractiveService } from './interactive.service';

jest.mock('../whatsapp/whatsapp.service', () => ({
  WhatsAppService: class {},
}));

describe('InteractiveService', () => {
  let service: InteractiveService;
  let prisma: PrismaService;

  const mockPrisma = {
    interactiveMessage: {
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
        InteractiveService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: WhatsAppService,
          useValue: {
            sendInteractiveMessage: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<InteractiveService>(InteractiveService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an interactive message successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        name: 'Product Selection',
        type: 'buttons',
        content: 'Which product would you like?',
        buttons: JSON.stringify([
          { id: '1', title: 'Product A', type: 'reply' },
          { id: '2', title: 'Product B', type: 'reply' },
        ]),
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockMessage = {
        id: 'message-123',
        ...dto,
        businessId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.interactiveMessage.create.mockResolvedValue(mockMessage);

      const result = await service.create(businessId, userId, dto);

      expect(result).toEqual(mockMessage);
    });

    it('should throw NotFoundException if user does not have access', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { name: 'Test', type: 'buttons', content: 'Test' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(null);

      await expect(service.create(businessId, userId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByBusiness', () => {
    it('should return all interactive messages for a business', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockMessages = [
        { id: 'msg-1', name: 'Buttons' },
        { id: 'msg-2', name: 'List' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.interactiveMessage.findMany.mockResolvedValue(mockMessages);

      const result = await service.findByBusiness(businessId, userId);

      expect(result).toEqual(mockMessages);
    });
  });

  describe('delete', () => {
    it('should delete an interactive message', async () => {
      const messageId = 'message-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.interactiveMessage.delete.mockResolvedValue({});

      const result = await service.delete(messageId, businessId, userId);

      expect(result).toEqual({ message: 'Interactive message deleted successfully' });
    });
  });
});
