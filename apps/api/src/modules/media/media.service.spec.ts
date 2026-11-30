import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from '../../common/storage/storage.service';
import { MediaService } from './media.service';

describe('MediaService', () => {
  let service: MediaService;

  const mockPrisma = {
    mediaFile: {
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
        MediaService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: StorageService,
          useValue: {
            resolveUrl: jest.fn((u: string) => Promise.resolve(u)),
            put: jest.fn(),
            isRemote: false,
          },
        },
      ],
    }).compile();

    service = module.get<MediaService>(MediaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('upload', () => {
    it('should upload media successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        name: 'product-image.jpg',
        type: 'image',
        size: 1024000,
        url: 'https://example.com/image.jpg',
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockMedia = {
        id: 'media-123',
        ...dto,
        businessId,
        uploadedBy: userId,
        usedInMessages: 0,
        uploadedAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.mediaFile.create.mockResolvedValue(mockMedia);

      const result = await service.upload(businessId, userId, dto);

      expect(result).toEqual(mockMedia);
    });

    it('should throw NotFoundException if user does not have access', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { name: 'image.jpg', type: 'image', size: 1024, url: 'url' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(null);

      await expect(service.upload(businessId, userId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByBusiness', () => {
    it('should return all media for a business', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockMedia = [
        { id: 'media-1', name: 'image1.jpg' },
        { id: 'media-2', name: 'image2.jpg' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.mediaFile.findMany.mockResolvedValue(mockMedia);

      const result = await service.findByBusiness(businessId, userId);

      expect(result).toEqual(mockMedia);
    });
  });

  describe('delete', () => {
    it('should delete media', async () => {
      const mediaId = 'media-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.mediaFile.delete.mockResolvedValue({});

      const result = await service.delete(mediaId, businessId, userId);

      expect(result).toEqual({ message: 'Media file deleted successfully' });
    });
  });
});
