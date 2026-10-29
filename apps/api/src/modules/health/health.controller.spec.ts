import { Test, TestingModule } from "@nestjs/testing";
import { PrismaService } from "../../common/prisma/prisma.service";
import { HealthController } from "./health.controller";

describe("HealthController", () => {
  let controller: HealthController;
  let prisma: PrismaService;

  const mockPrisma = {
    $queryRaw: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("check", () => {
    it("should return healthy status when database is connected", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([]);

      const result = await controller.check();

      expect(result.status).toBe("ok");
      expect(result.service).toBe("replypilot-api");
      expect(result.checks.database.status).toBe("connected");
    });

    it("should return degraded status when database fails", async () => {
      mockPrisma.$queryRaw.mockRejectedValue(new Error("Connection failed"));

      const result = await controller.check();

      expect(result.status).toBe("degraded");
      expect(result.checks.database.status).toBe("error");
      expect(result.checks.database.error).toBeDefined();
    });
  });
});
