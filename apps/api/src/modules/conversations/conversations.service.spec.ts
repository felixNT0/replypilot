import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PrismaService } from "../../common/prisma/prisma.service";
import { WebsocketsGateway } from "../websockets/websockets.gateway";
import { ConversationsService } from "./conversations.service";

describe("ConversationsService", () => {
  let service: ConversationsService;
  const mockPrisma = {
    businessMember: { findUnique: jest.fn(), findMany: jest.fn() },
    conversation: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      groupBy: jest.fn(),
    },
  };
  const mockGateway = { broadcastToBusiness: jest.fn() };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ConversationsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: WebsocketsGateway, useValue: mockGateway },
      ],
    }).compile();
    service = module.get(ConversationsService);
    jest.clearAllMocks();
  });

  describe("recordCsat", () => {
    it("rejects ratings outside 1-5", async () => {
      await expect(
        service.recordCsat("c1", "b1", "u1", 9),
      ).rejects.toThrow(BadRequestException);
    });

    it("records a valid rating", async () => {
      mockPrisma.businessMember.findUnique.mockResolvedValue({ userId: "u1" });
      mockPrisma.conversation.findFirst.mockResolvedValue({ id: "c1" });
      mockPrisma.conversation.update.mockResolvedValue({ id: "c1", csatRating: 5 });
      const res = await service.recordCsat("c1", "b1", "u1", 5);
      expect(res.csatRating).toBe(5);
    });

    it("404s for foreign conversation", async () => {
      mockPrisma.businessMember.findUnique.mockResolvedValue({ userId: "u1" });
      mockPrisma.conversation.findFirst.mockResolvedValue(null);
      await expect(service.recordCsat("c1", "b1", "u1", 3)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("pickRoundRobinAssignee", () => {
    it("assigns to member with fewest open conversations", async () => {
      mockPrisma.businessMember.findMany.mockResolvedValue([
        { userId: "u1" },
        { userId: "u2" },
      ]);
      mockPrisma.conversation.groupBy.mockResolvedValue([
        { assignedToId: "u1", _count: { _all: 3 } },
        { assignedToId: "u2", _count: { _all: 1 } },
      ]);
      const assignee = await service.pickRoundRobinAssignee("b1");
      expect(assignee).toBe("u2");
    });

    it("returns null with no members", async () => {
      mockPrisma.businessMember.findMany.mockResolvedValue([]);
      expect(await service.pickRoundRobinAssignee("b1")).toBeNull();
    });
  });
});
