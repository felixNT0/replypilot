import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Test, TestingModule } from "@nestjs/testing";
import { AuditService } from "../../common/audit/audit.service";
import { PrismaService } from "../../common/prisma/prisma.service";
import { BillingService } from "./billing.service";
import { StripeProvider } from "./providers/stripe.provider";
import { PaystackProvider } from "./providers/paystack.provider";
import { FlutterwaveProvider } from "./providers/flutterwave.provider";

describe("BillingService", () => {
  let service: BillingService;

  const mockPrisma = {
    subscriptionPlan: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      upsert: jest.fn(),
    },
    subscription: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
    },
    paymentEvent: {
      create: jest.fn(),
      findUnique: jest.fn(),
    },
    businessMember: { findUnique: jest.fn() },
    business: { findUnique: jest.fn() },
  };

  const mockAudit = { log: jest.fn() };
  const mockStripe = {
    name: "stripe",
    isConfigured: jest.fn().mockReturnValue(true),
    createCheckout: jest.fn().mockResolvedValue({ checkoutUrl: "https://checkout.stripe.com/x" }),
    parseWebhook: jest.fn(),
    verifyCheckout: jest.fn(),
  };
  const mockPaystack = {
    name: "paystack",
    isConfigured: jest.fn().mockReturnValue(false),
    createCheckout: jest.fn(),
    parseWebhook: jest.fn(),
    verifyCheckout: jest.fn(),
  };
  const mockFlutterwave = {
    name: "flutterwave",
    isConfigured: jest.fn().mockReturnValue(false),
    createCheckout: jest.fn(),
    parseWebhook: jest.fn(),
    verifyCheckout: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AuditService, useValue: mockAudit },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue("http://localhost:3000") } },
        { provide: StripeProvider, useValue: mockStripe },
        { provide: PaystackProvider, useValue: mockPaystack },
        { provide: FlutterwaveProvider, useValue: mockFlutterwave },
      ],
    }).compile();

    service = module.get<BillingService>(BillingService);
    jest.clearAllMocks();
    mockStripe.isConfigured.mockReturnValue(true);
    mockPaystack.isConfigured.mockReturnValue(false);
    mockFlutterwave.isConfigured.mockReturnValue(false);
  });

  it("listPlans returns active plans ordered", async () => {
    mockPrisma.subscriptionPlan.findMany.mockResolvedValue([{ key: "pro" }]);
    const plans = await service.listPlans();
    expect(plans).toHaveLength(1);
    expect(mockPrisma.subscriptionPlan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: true } }),
    );
  });

  it("createCheckout rejects unconfigured providers", async () => {
    mockPrisma.businessMember.findUnique.mockResolvedValue({ role: "OWNER" });
    await expect(
      service.createCheckout("b1", "u1", "pro", "paystack"),
    ).rejects.toThrow(BadRequestException);
  });

  it("createCheckout rejects AGENT role", async () => {
    mockPrisma.businessMember.findUnique.mockResolvedValue({ role: "AGENT" });
    await expect(
      service.createCheckout("b1", "u1", "pro", "stripe"),
    ).rejects.toThrow(ForbiddenException);
  });

  it("createCheckout rejects unknown plan", async () => {
    mockPrisma.businessMember.findUnique.mockResolvedValue({ role: "OWNER" });
    mockPrisma.subscriptionPlan.findUnique.mockResolvedValue(null);
    await expect(
      service.createCheckout("b1", "u1", "nope", "stripe"),
    ).rejects.toThrow(NotFoundException);
  });

  it("createCheckout returns stripe checkout url for valid plan", async () => {
    mockPrisma.businessMember.findUnique.mockResolvedValue({ role: "OWNER" });
    mockPrisma.subscriptionPlan.findUnique.mockResolvedValue({
      id: "p1",
      key: "pro",
      displayName: "Pro",
      isActive: true,
      priceMonthlyUsd: 4900,
      priceMonthlyNgn: 7500000,
    });
    mockPrisma.business.findUnique.mockResolvedValue({
      members: [{ user: { email: "owner@test.com" } }],
    });

    const res = await service.createCheckout("b1", "u1", "pro", "stripe");
    expect(res.checkoutUrl).toContain("checkout.stripe.com");
    expect(mockStripe.createCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        planKey: "pro",
        currency: "USD",
        amount: 4900,
        metadata: expect.objectContaining({ businessId: "b1", planKey: "pro" }),
      }),
    );
  });

  it("handleWebhook is idempotent for duplicate events", async () => {
    mockStripe.parseWebhook.mockResolvedValue({
      eventId: "evt_1",
      type: "customer.subscription.updated",
      subscriptionEvent: {
        providerSubscriptionId: "sub_1",
        planKey: "pro",
        status: "ACTIVE",
        metadata: { businessId: "b1" },
      },
    });
    mockPrisma.paymentEvent.create.mockRejectedValue(new Error("unique"));
    mockPrisma.paymentEvent.findUnique.mockResolvedValue({ processedAt: new Date() });

    const res = await service.handleWebhook("stripe", Buffer.from("{}"), {});
    expect(res).toEqual({ received: true, duplicate: true });
    expect(mockPrisma.subscription.upsert).not.toHaveBeenCalled();
  });

  it("handleWebhook upserts subscription on new event", async () => {
    mockStripe.parseWebhook.mockResolvedValue({
      eventId: "evt_2",
      type: "customer.subscription.created",
      subscriptionEvent: {
        providerSubscriptionId: "sub_2",
        planKey: "pro",
        status: "ACTIVE",
        currentPeriodEnd: new Date("2030-01-01"),
        metadata: { businessId: "b1" },
      },
    });
    mockPrisma.paymentEvent.create.mockResolvedValue({});
    mockPrisma.subscriptionPlan.findUnique.mockResolvedValue({ id: "plan-pro" });
    mockPrisma.subscription.upsert.mockResolvedValue({});

    const res = await service.handleWebhook("stripe", Buffer.from("{}"), {});
    expect(res).toEqual({ received: true });
    expect(mockPrisma.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { businessId: "b1" },
        create: expect.objectContaining({ status: "ACTIVE", planId: "plan-pro" }),
      }),
    );
  });

  it("cancelSubscription marks cancelAtPeriodEnd", async () => {
    mockPrisma.businessMember.findUnique.mockResolvedValue({ role: "OWNER" });
    mockPrisma.subscription.findUnique.mockResolvedValue({
      id: "s1",
      status: "ACTIVE",
    });
    mockPrisma.subscription.update.mockResolvedValue({});

    const res = await service.cancelSubscription("b1", "u1");
    expect(res.message).toContain("cancel");
    expect(mockPrisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { cancelAtPeriodEnd: true },
      }),
    );
  });

  it("getPlanLimits falls back to free plan without subscription", async () => {
    mockPrisma.subscription.findUnique.mockResolvedValue(null);
    mockPrisma.subscriptionPlan.findUnique.mockResolvedValue({
      key: "free",
      maxContacts: 100,
    });
    const plan = await service.getPlanLimits("b1");
    expect(plan?.maxContacts).toBe(100);
  });

  it("verifyReturnCheckout activates subscription on verified payment", async () => {
    mockPrisma.businessMember.findUnique.mockResolvedValue({
      userId: "u1",
      businessId: "b1",
      role: "OWNER",
    });
    mockStripe.verifyCheckout.mockResolvedValue({
      planKey: "pro",
      providerCustomerId: "cus_123",
      providerSubscriptionId: "sub_123",
      metadata: { businessId: "b1", planKey: "pro" },
    });
    mockPrisma.subscriptionPlan.findUnique.mockResolvedValue({
      id: "plan-pro",
      key: "pro",
    });

    const result = await service.verifyReturnCheckout(
      "b1",
      "u1",
      "stripe",
      "cs_test_123",
    );

    expect(result).toEqual({ verified: true, planKey: "pro" });
    expect(mockPrisma.subscription.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { businessId: "b1" },
        update: expect.objectContaining({ status: "ACTIVE" }),
      }),
    );
  });

  it("verifyReturnCheckout returns verified:false for unpaid/failed refs", async () => {
    mockPrisma.businessMember.findUnique.mockResolvedValue({
      userId: "u1",
      businessId: "b1",
      role: "OWNER",
    });
    mockStripe.verifyCheckout.mockResolvedValue(null);

    const result = await service.verifyReturnCheckout(
      "b1",
      "u1",
      "stripe",
      "cs_test_unpaid",
    );

    expect(result).toEqual({ verified: false });
    expect(mockPrisma.subscription.upsert).not.toHaveBeenCalled();
  });

  it("verifyReturnCheckout rejects cross-tenant access", async () => {
    mockPrisma.businessMember.findUnique.mockResolvedValue(null);

    await expect(
      service.verifyReturnCheckout("b1", "u2", "stripe", "cs_test_123"),
    ).rejects.toThrow();
    expect(mockStripe.verifyCheckout).not.toHaveBeenCalled();
  });
});
