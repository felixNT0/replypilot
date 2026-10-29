import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Test, TestingModule } from "@nestjs/testing";
import { PrismaService } from "../../common/prisma/prisma.service";
import { AuthService } from "./auth.service";

jest.mock("bcrypt", () => ({
  hash: jest.fn().mockResolvedValue("hashed-password"),
  compare: jest.fn().mockResolvedValue(true),
}));

describe("AuthService", () => {
  let service: AuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("register", () => {
    it("should register a new user successfully", async () => {
      const registerDto = {
        email: "test@example.com",
        password: "password123",
        firstName: "Test",
        lastName: "User",
      };

      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: "user-id",
        email: registerDto.email,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
      });
      mockJwtService.sign.mockReturnValue("jwt-token");
      mockConfigService.get.mockReturnValue("7d");

      const result = await service.register(registerDto);

      expect(result).toHaveProperty("accessToken");
      expect(result).toHaveProperty("user");
      expect(result.user.email).toBe(registerDto.email);
      expect(mockPrisma.user.create).toHaveBeenCalled();
    });

    it("should throw conflict exception if email already exists", async () => {
      const registerDto = {
        email: "test@example.com",
        password: "password123",
      };

      mockPrisma.user.findUnique.mockResolvedValue({ id: "existing-user" });

      await expect(service.register(registerDto)).rejects.toThrow(
        "Email already registered",
      );
    });
  });

  describe("login", () => {
    it("should login successfully with valid credentials", async () => {
      const loginDto = {
        email: "test@example.com",
        password: "password123",
      };

      const mockUser = {
        id: "user-id",
        email: loginDto.email,
        password: "hashed-password",
        firstName: "Test",
        lastName: "User",
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockJwtService.sign.mockReturnValue("jwt-token");
      mockConfigService.get.mockReturnValue("7d");

      const result = await service.login(loginDto);

      expect(result).toHaveProperty("accessToken");
      expect(result.user.email).toBe(loginDto.email);
    });

    it("should throw unauthorized exception with invalid credentials", async () => {
      const loginDto = {
        email: "test@example.com",
        password: "wrong-password",
      };

      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        "Invalid credentials",
      );
    });
  });

  describe("validateUser", () => {
    it("should validate user successfully", async () => {
      const mockUser = {
        id: "user-id",
        email: "test@example.com",
        firstName: "Test",
        lastName: "User",
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.validateUser("user-id");

      expect(result).toEqual(mockUser);
    });

    it("should throw unauthorized exception if user not found", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(service.validateUser("invalid-id")).rejects.toThrow(
        "User not found",
      );
    });
  });
});
