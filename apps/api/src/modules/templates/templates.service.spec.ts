import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { TemplatesService } from './templates.service';
import { PrismaService } from '../../common/prisma/prisma.service';

describe('TemplatesService', () => {
  let service: TemplatesService;
  let prisma: PrismaService;

  const mockPrisma = {
    messageTemplate: {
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
        TemplatesService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<TemplatesService>(TemplatesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a template successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        name: 'Welcome Message',
        category: 'greetings',
        content: 'Hello! Welcome to our business.',
        variables: ['name'],
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockTemplate = {
        id: 'template-123',
        ...dto,
        businessId,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.messageTemplate.create.mockResolvedValue(mockTemplate);

      const result = await service.create(businessId, userId, dto);

      expect(result).toEqual(mockTemplate);
      expect(mockPrisma.messageTemplate.create).toHaveBeenCalledWith({
        data: {
          businessId,
          name: dto.name,
          category: dto.category,
          content: dto.content,
          variables: dto.variables,
          isActive: true,
        },
      });
    });

    it('should throw NotFoundException if user does not have access', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        name: 'Welcome Message',
        content: 'Hello!',
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(null);

      await expect(service.create(businessId, userId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByBusiness', () => {
    it('should return all templates for a business', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockTemplates = [
        { id: 'template-1', name: 'Template 1' },
        { id: 'template-2', name: 'Template 2' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.messageTemplate.findMany.mockResolvedValue(mockTemplates);

      const result = await service.findByBusiness(businessId, userId);

      expect(result).toEqual(mockTemplates);
      expect(mockPrisma.messageTemplate.findMany).toHaveBeenCalledWith({
        where: { businessId },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('findById', () => {
    it('should return a template by ID', async () => {
      const templateId = 'template-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockTemplate = { id: templateId, name: 'Test Template' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.messageTemplate.findFirst.mockResolvedValue(mockTemplate);

      const result = await service.findById(templateId, businessId, userId);

      expect(result).toEqual(mockTemplate);
    });

    it('should throw NotFoundException if template not found', async () => {
      const templateId = 'template-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.messageTemplate.findFirst.mockResolvedValue(null);

      await expect(service.findById(templateId, businessId, userId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a template', async () => {
      const templateId = 'template-123';
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { name: 'Updated Template' };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockTemplate = { id: templateId, name: 'Updated Template' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.messageTemplate.update.mockResolvedValue(mockTemplate);

      const result = await service.update(templateId, businessId, userId, dto);

      expect(result).toEqual(mockTemplate);
      expect(mockPrisma.messageTemplate.update).toHaveBeenCalledWith({
        where: { id: templateId },
        data: dto,
      });
    });
  });

  describe('delete', () => {
    it('should delete a template', async () => {
      const templateId = 'template-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.messageTemplate.delete.mockResolvedValue({});

      const result = await service.delete(templateId, businessId, userId);

      expect(result).toEqual({ message: 'Template deleted successfully' });
      expect(mockPrisma.messageTemplate.delete).toHaveBeenCalledWith({
        where: { id: templateId },
      });
    });
  });
});
