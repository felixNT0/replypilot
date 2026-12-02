import { Test, TestingModule } from "@nestjs/testing";
import * as crypto from "crypto";
import { Request, Response } from "express";
import { AiService } from "../../ai/ai.service";
import { AutoRepliesService } from "../../auto-replies/auto-replies.service";
import { RoutingService } from "../../routing/routing.service";
import { WebsocketsGateway } from "../../websockets/websockets.gateway";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { WhatsAppService } from "../whatsapp.service";
import { BillingService } from "../../billing/billing.service";
import { WebhooksService } from "./webhooks.service";

jest.mock("../../ai/ai.service", () => ({ AiService: class {} }));
jest.mock("../../auto-replies/auto-replies.service", () => ({
  AutoRepliesService: class {},
}));
jest.mock("../../routing/routing.service", () => ({ RoutingService: class {} }));
jest.mock("../../websockets/websockets.gateway", () => ({
  WebsocketsGateway: class {},
}));
jest.mock("../whatsapp.service", () => ({ WhatsAppService: class {} }));

describe("WebhooksService", () => {
  let service: WebhooksService;

  const mockPrisma = {
    $transaction: jest.fn(),
    whatsAppAccount: { findFirst: jest.fn() },
  };

  const mockRes = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.send = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res as Response;
  };

  const sign = (payload: string) =>
    "sha256=" +
    crypto
      .createHmac("sha256", process.env.META_APP_SECRET || "")
      .update(payload)
      .digest("hex");

  beforeEach(async () => {
    process.env.META_APP_SECRET = "test-secret";
    process.env.META_VERIFY_TOKEN = "test-verify";

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhooksService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RoutingService, useValue: { applyToConversation: jest.fn() } },
        {
          provide: WhatsAppService,
          useValue: { sendTextMessage: jest.fn() },
        },
        { provide: AiService, useValue: { generateResponse: jest.fn() } },
        {
          provide: AutoRepliesService,
          useValue: { findMatchingReply: jest.fn() },
        },
        {
          provide: BillingService,
          useValue: { getPlanLimits: jest.fn().mockResolvedValue({ aiRepliesEnabled: true }) },
        },
        {
          provide: WebsocketsGateway,
          useValue: {
            broadcastToBusiness: jest.fn(),
            broadcastToConversation: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(WebhooksService);
    jest.clearAllMocks();
  });

  describe("verifyWebhook", () => {
    it("returns challenge on valid verify token", () => {
      const req = {
        query: {
          "hub.mode": "subscribe",
          "hub.verify_token": "test-verify",
          "hub.challenge": "challenge-123",
        },
      } as unknown as Request;
      const res = mockRes();

      service.verifyWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.send).toHaveBeenCalledWith("challenge-123");
    });

    it("rejects invalid verify token", () => {
      const req = {
        query: {
          "hub.mode": "subscribe",
          "hub.verify_token": "wrong",
          "hub.challenge": "challenge-123",
        },
      } as unknown as Request;
      const res = mockRes();

      service.verifyWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
    });
  });

  describe("handleWebhook", () => {
    const buildPayload = () =>
      JSON.stringify({
        object: "whatsapp_business_account",
        entry: [
          {
            changes: [
              {
                field: "messages",
                value: {
                  metadata: { phone_number_id: "pn-1" },
                  messages: [
                    {
                      id: "wamid.test1",
                      from: "15551234567",
                      timestamp: "1700000000",
                      type: "text",
                      text: { body: "Hello" },
                    },
                  ],
                },
              },
            ],
          },
        ],
      });

    it("rejects requests with invalid signature", async () => {
      const payload = buildPayload();
      const req = {
        headers: { "x-hub-signature-256": "sha256=invalid" },
        body: JSON.parse(payload),
        rawBody: payload,
      } as unknown as Request;
      const res = mockRes();

      await service.handleWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it("processes a valid message event", async () => {
      const payload = buildPayload();
      mockPrisma.whatsAppAccount.findFirst.mockResolvedValue({
        id: "acc-1",
        businessId: "biz-1",
      });
      mockPrisma.$transaction.mockImplementation(async (fn: any) =>
        fn({
          contact: {
            upsert: jest.fn().mockResolvedValue({ id: "contact-1" }),
          },
          message: {
            findUnique: jest.fn().mockResolvedValue(null),
            create: jest.fn().mockResolvedValue({}),
          },
          conversation: {
            findFirst: jest.fn().mockResolvedValue({
              id: "conv-1",
              status: "OPEN",
              mode: "AI",
            }),
            update: jest.fn().mockResolvedValue({}),
          },
        }),
      );

      const req = {
        headers: { "x-hub-signature-256": sign(payload) },
        body: JSON.parse(payload),
        rawBody: payload,
      } as unknown as Request;
      const res = mockRes();

      await service.handleWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it("skips when no WhatsApp account matches", async () => {
      const payload = buildPayload();
      mockPrisma.whatsAppAccount.findFirst.mockResolvedValue(null);

      const req = {
        headers: { "x-hub-signature-256": sign(payload) },
        body: JSON.parse(payload),
        rawBody: payload,
      } as unknown as Request;
      const res = mockRes();

      await service.handleWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });
});
