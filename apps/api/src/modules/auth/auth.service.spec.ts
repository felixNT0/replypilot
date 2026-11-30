import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Test, TestingModule } from "@nestjs/testing";
import { MailService } from "../../common/mail/mail.service";
import { PrismaService } from "../../common/prisma/prisma.service";
import { AuthService } from "./auth.service";

jest.mock("bcrypt", () => ({
  hash: jest.fn().mockResolvedValue("hashed-password"),
  compare: jest.fn().mockResolvedValue(true),
}));

describe("AuthService", () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  const mockMailService = {
    sendMail: jest.fn().mockResolvedValue({}),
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
        {
          provide: MailService,
          useValue: mockMailService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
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

describe("AuthService password reset", () => {
  let service: AuthService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockMailService = { sendMail: jest.fn().mockResolvedValue({}) };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: { sign: jest.fn(), verify: jest.fn() } },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue("7d") },
        },
        { provide: MailService, useValue: mockMailService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it("forgotPassword returns success for unknown email without leaking", async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    const result = await service.forgotPassword({ email: "nobody@test.com" });
    expect(result.message).toContain("reset link");
    expect(mockMailService.sendMail).not.toHaveBeenCalled();
  });

  it("forgotPassword stores hashed token and sends email", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      email: "a@b.com",
    });
    mockPrisma.user.update.mockResolvedValue({});
    const result = await service.forgotPassword({ email: "a@b.com" });
    expect(result.message).toContain("reset link");
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          passwordResetToken: expect.any(String),
          passwordResetExpires: expect.any(Date),
        }),
      }),
    );
    expect(mockMailService.sendMail).toHaveBeenCalled();
  });

  it("resetPassword rejects invalid token", async () => {
    mockPrisma.user.findFirst.mockResolvedValue(null);
    await expect(
      service.resetPassword({ token: "bad", password: "newpassword1" }),
    ).rejects.toThrow("Invalid or expired reset token");
  });

  it("resetPassword updates password and clears token", async () => {
    mockPrisma.user.findFirst.mockResolvedValue({ id: "u1" });
    mockPrisma.user.update.mockResolvedValue({});
    const result = await service.resetPassword({
      token: "tok",
      password: "newpassword1",
    });
    expect(result.message).toContain("reset successfully");
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          passwordResetToken: null,
          passwordResetExpires: null,
        }),
      }),
    );
  });
});

describe("AuthService refresh tokens", () => {
  let service: AuthService;
  let jwtVerify: jest.Mock;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  const mockMailService = { sendMail: jest.fn().mockResolvedValue({}) };
  const mockJwt = { sign: jest.fn().mockReturnValue("signed"), verify: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue("7d") } },
        { provide: MailService, useValue: mockMailService },
      ],
    }).compile();
    service = module.get<AuthService>(AuthService);
    jwtVerify = mockJwt.verify;
    jest.clearAllMocks();
    mockJwt.sign.mockReturnValue("signed");
  });

  it("refresh rejects an invalid JWT", async () => {
    jwtVerify.mockImplementation(() => { throw new Error("bad"); });
    await expect(service.refresh({ refreshToken: "x" })).rejects.toThrow(
      "Invalid refresh token",
    );
  });

  it("refresh rejects non-refresh token types", async () => {
    jwtVerify.mockReturnValue({ sub: "u1", email: "a@b.c", type: "access" });
    await expect(service.refresh({ refreshToken: "x" })).rejects.toThrow(
      "Invalid token type",
    );
  });

  it("refresh rejects revoked tokens", async () => {
    jwtVerify.mockReturnValue({ sub: "u1", email: "a@b.c", type: "refresh" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      email: "a@b.c",
      refreshTokenHash: "different-hash",
    });
    await expect(service.refresh({ refreshToken: "x" })).rejects.toThrow(
      "Refresh token revoked or invalid",
    );
  });

  it("refresh rotates tokens for a valid session", async () => {
    const crypto = await import("crypto");
    const rawToken = "raw-refresh";
    const hash = crypto.createHash("sha256").update(rawToken).digest("hex");
    jwtVerify.mockReturnValue({ sub: "u1", email: "a@b.c", type: "refresh" });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u1",
      email: "a@b.c",
      firstName: "A",
      lastName: "B",
      refreshTokenHash: hash,
    });
    mockPrisma.user.update.mockResolvedValue({});

    const result = await service.refresh({ refreshToken: rawToken });
    expect(result.accessToken).toBe("signed");
    expect(result.refreshToken).toBe("signed");
    expect(result.user.id).toBe("u1");
    // hash of the NEW refresh token stored (rotate)
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ refreshTokenHash: expect.any(String) }),
      }),
    );
  });

  it("logout clears the refresh token hash", async () => {
    mockPrisma.user.update.mockResolvedValue({});
    await service.logout("u1");
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { refreshTokenHash: null },
    });
  });
});
