import { ForbiddenException } from "@nestjs/common";
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { MailService } from '../../common/mail/mail.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from "../../common/audit/audit.service";
import { BillingService } from "../billing/billing.service";
import { TeamService } from './team.service';

describe('TeamService', () => {
  let service: TeamService;

  const mockBilling = { getPlanLimits: jest.fn() };
  const mockPrisma = {
    businessMember: {
      create: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    teamInvite: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    business: {
      findUnique: jest.fn(),
    },
  };

  const mockMailService = {
    sendMail: jest.fn().mockResolvedValue(true),
  };

  const mockConfigService = {
    get: jest.fn((key: string) =>
      key === 'FRONTEND_URL' ? 'http://localhost:3000' : undefined,
    ),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeamService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: MailService,
          useValue: mockMailService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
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

    service = module.get<TeamService>(TeamService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockBilling.getPlanLimits.mockResolvedValue(null);
  });

  describe('createInvite', () => {
    it('should create a team invite successfully', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = {
        email: 'newagent@company.com',
        role: 'AGENT',
      };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockInvite = {
        id: 'invite-123',
        ...dto,
        businessId,
        status: 'PENDING',
        createdAt: new Date(),
        expiresAt: new Date(),
      };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.teamInvite.create.mockResolvedValue(mockInvite);

      const result = await service.createInvite(businessId, userId, dto);

      expect(result).toEqual(mockInvite);
    });
  });

  describe('getMembers', () => {
    it('should return all team members', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockMembers = [
        { id: 'member-1', role: 'OWNER' },
        { id: 'member-2', role: 'AGENT' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.businessMember.findMany.mockResolvedValue(mockMembers);

      const result = await service.getMembers(businessId, userId);

      expect(result).toEqual(mockMembers);
    });
  });

  describe('getInvites', () => {
    it('should return all team invites', async () => {
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockInvites = [
        { id: 'invite-1', status: 'PENDING' },
        { id: 'invite-2', status: 'ACCEPTED' },
      ];

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.teamInvite.findMany.mockResolvedValue(mockInvites);

      const result = await service.getInvites(businessId, userId);

      expect(result).toEqual(mockInvites);
    });
  });

  describe('updateInvite', () => {
    it('should update an invite', async () => {
      const inviteId = 'invite-123';
      const businessId = 'business-123';
      const userId = 'user-123';
      const dto = { status: 'ACCEPTED' };

      const mockMembership = { id: 'member-123', role: 'OWNER' };
      const mockInvite = { id: inviteId, status: 'ACCEPTED' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.teamInvite.update.mockResolvedValue(mockInvite);

      const result = await service.updateInvite(inviteId, businessId, userId, dto);

      expect(result).toEqual(mockInvite);
    });
  });

  describe('deleteInvite', () => {
    it('should delete an invite', async () => {
      const inviteId = 'invite-123';
      const businessId = 'business-123';
      const userId = 'user-123';

      const mockMembership = { id: 'member-123', role: 'OWNER' };

      mockPrisma.businessMember.findUnique.mockResolvedValue(mockMembership);
      mockPrisma.teamInvite.delete.mockResolvedValue({});

      const result = await service.deleteInvite(inviteId, businessId, userId);

      expect(result).toEqual({ message: 'Invite deleted successfully' });
    });
  });

  describe("plan limits", () => {
    it("blocks invites when team seat quota is reached", async () => {
      mockPrisma.businessMember.findUnique.mockResolvedValue({
        id: "m1",
        role: "OWNER",
      });
      mockBilling.getPlanLimits.mockResolvedValue({
        displayName: "Free",
        maxTeamMembers: 2,
      });
      mockPrisma.businessMember.count.mockResolvedValue(2);

      await expect(
        service.createInvite("business-1", "user-1", {
          email: "new@test.com",
          role: "AGENT",
        } as any),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.teamInvite.create).not.toHaveBeenCalled();
    });
  });
});
