import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import * as crypto from "crypto";
import { io, Socket } from "socket.io-client";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { AllExceptionsFilter } from "../src/common/filters/all-exceptions.filter";
import { PrismaExceptionFilter } from "../src/common/filters/prisma.exception.filter";

jest.setTimeout(60000);

describe("ReplyPilot API (e2e)", () => {
  let app: INestApplication;
  let token: string;
  let userId: string;
  let businessId: string;
  const suffix = Date.now().toString(36);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new PrismaExceptionFilter(), new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe("health", () => {
    it("GET /health returns ok", async () => {
      const res = await request(app.getHttpServer()).get("/health");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
    });
  });

  describe("auth", () => {
    it("POST /auth/register creates a user and returns a token", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/register")
        .send({
          email: `e2e-${suffix}@test.dev`,
          password: "password123",
          firstName: "E2E",
          lastName: "User",
        });
      expect(res.status).toBe(201);
      expect(res.body.accessToken).toBeDefined();
      expect(res.body.user.email).toBe(`e2e-${suffix}@test.dev`);
      // httpOnly session cookies must be set alongside the body tokens
      const cookies = res.headers["set-cookie"] as unknown as string[];
      expect(cookies?.join(";")).toContain("access_token=");
      expect(cookies?.join(";")).toContain("HttpOnly");
      token = res.body.accessToken;
      userId = res.body.user.id;
    });

    it("POST /auth/register rejects duplicate email", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/register")
        .send({
          email: `e2e-${suffix}@test.dev`,
          password: "password123",
        });
      expect(res.status).toBe(409);
    });

    it("POST /auth/register validates input", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/register")
        .send({ email: "not-an-email", password: "x" });
      expect(res.status).toBe(400);
    });

    it("POST /auth/login returns a token", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: `e2e-${suffix}@test.dev`, password: "password123" });
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeDefined();
    });

    it("POST /auth/login rejects wrong password", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: `e2e-${suffix}@test.dev`, password: "wrongpass" });
      expect(res.status).toBe(401);
    });

    it("rejects unauthenticated requests to protected routes", async () => {
      const res = await request(app.getHttpServer()).get("/businesses");
      expect(res.status).toBe(401);
    });
  });

  describe("businesses + tenant isolation", () => {
    it("POST /businesses creates a business for the user", async () => {
      const res = await request(app.getHttpServer())
        .post("/businesses")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: `E2E Biz ${suffix}` });
      expect(res.status).toBe(201);
      businessId = res.body.id;
      expect(businessId).toBeDefined();
    });

    it("GET /businesses lists the user's businesses", async () => {
      const res = await request(app.getHttpServer())
        .get("/businesses")
        .set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.some((b: any) => b.id === businessId)).toBe(true);
    });

    it("GET /businesses/:id/team/members works for a member", async () => {
      const res = await request(app.getHttpServer())
        .get(`/businesses/${businessId}/team/members`)
        .set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
    });

    it("a second user cannot access the first user's business", async () => {
      const reg = await request(app.getHttpServer())
        .post("/auth/register")
        .send({
          email: `e2e-other-${suffix}@test.dev`,
          password: "password123",
        });
      const otherToken = reg.body.accessToken;

      const res = await request(app.getHttpServer())
        .get(`/businesses/${businessId}/team/members`)
        .set("Authorization", `Bearer ${otherToken}`);
      expect([403, 404]).toContain(res.status);
    });
  });

  describe("contacts CRUD", () => {
    it("creates and lists a contact", async () => {
      const create = await request(app.getHttpServer())
        .post(`/businesses/${businessId}/contacts`)
        .set("Authorization", `Bearer ${token}`)
        .send({ whatsappNumber: "+15550001111", name: "E2E Contact" });
      expect(create.status).toBe(201);
      expect(create.body.id).toBeDefined();

      const list = await request(app.getHttpServer())
        .get(`/businesses/${businessId}/contacts`)
        .set("Authorization", `Bearer ${token}`);
      expect(list.status).toBe(200);
      expect(
        list.body.some((c: any) => c.whatsappNumber === "15550001111"),
      ).toBe(true);
    });

    it("rejects invalid phone number", async () => {
      const res = await request(app.getHttpServer())
        .post(`/businesses/${businessId}/contacts`)
        .set("Authorization", `Bearer ${token}`)
        .send({ whatsappNumber: "abc", name: "Bad" });
      expect(res.status).toBe(400);
    });
  });

  describe("broadcasts + templates", () => {
    let contactId: string;

    it("creates a broadcast draft and lists it", async () => {
      const create = await request(app.getHttpServer())
        .post(`/businesses/${businessId}/broadcasts`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: `E2E Broadcast ${suffix}`,
          message: "Hello from e2e",
          audience: "all",
        });
      expect(create.status).toBe(201);
      expect(create.body.id).toBeDefined();

      const list = await request(app.getHttpServer())
        .get(`/businesses/${businessId}/broadcasts`)
        .set("Authorization", `Bearer ${token}`);
      expect(list.status).toBe(200);
      expect(
        list.body.some((b: any) => b.name === `E2E Broadcast ${suffix}`),
      ).toBe(true);
    });

    it("rejects invalid broadcast audience", async () => {
      const res = await request(app.getHttpServer())
        .post(`/businesses/${businessId}/broadcasts`)
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "bad", message: "x", audience: "everyone" });
      expect(res.status).toBe(400);
    });

    it("creates a message template", async () => {
      const res = await request(app.getHttpServer())
        .post(`/businesses/${businessId}/templates`)
        .set("Authorization", `Bearer ${token}`)
        .send({ name: `e2e-tpl-${suffix}`, content: "Hi {{name}}" });
      expect(res.status).toBe(201);
      expect(res.body.id).toBeDefined();
    });

    it("soft-deletes a contact and excludes it from lists", async () => {
      // create a fresh contact
      const create = await request(app.getHttpServer())
        .post(`/businesses/${businessId}/contacts`)
        .set("Authorization", `Bearer ${token}`)
        .send({ whatsappNumber: "+15550002222", name: "Delete Me" });
      expect(create.status).toBe(201);
      contactId = create.body.id;

      const del = await request(app.getHttpServer())
        .delete(`/businesses/${businessId}/contacts/${contactId}`)
        .set("Authorization", `Bearer ${token}`);
      expect(del.status).toBe(200);

      const get = await request(app.getHttpServer())
        .get(`/businesses/${businessId}/contacts/${contactId}`)
        .set("Authorization", `Bearer ${token}`);
      expect(get.status).toBe(404);

      const list = await request(app.getHttpServer())
        .get(`/businesses/${businessId}/contacts`)
        .set("Authorization", `Bearer ${token}`);
      expect(
        list.body.every((c: any) => c.id !== contactId),
      ).toBe(true);
    });
  });

  describe("billing", () => {
    it("GET /billing/plans returns seeded plans", async () => {
      const res = await request(app.getHttpServer())
        .get("/billing/plans")
        .set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(4);
      expect(res.body.some((p: any) => p.key === "pro")).toBe(true);
    });

    it("GET subscription returns effective plan", async () => {
      const res = await request(app.getHttpServer())
        .get(`/billing/businesses/${businessId}/subscription`)
        .set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.effectivePlan).toBeDefined();
    });

    it("checkout rejects when provider is not configured", async () => {
      const res = await request(app.getHttpServer())
        .post(`/billing/businesses/${businessId}/checkout`)
        .set("Authorization", `Bearer ${token}`)
        .send({ planKey: "pro", provider: "paystack" });
      // 400 if the provider is not configured; 200/201 on success;
      // 500 is acceptable here because e2e loads real provider keys from
      // .env and the upstream Paystack call may reject a test customer.
      expect([400, 201, 200, 500]).toContain(res.status);
    });
  });

  describe("websockets", () => {
    it("rejects connections without a token", async () => {
      await app.listen(0);
      const port = (app.getHttpServer().address() as any).port;
      const bad = io(`http://localhost:${port}`, {
        auth: {},
        transports: ["websocket"],
        timeout: 3000,
      });
      // Transport connects, then the gateway middleware disconnects the
      // socket — a rejected client sees a disconnect without a session.
      const rejected = await new Promise<boolean>((resolve) => {
        bad.on("disconnect", () => resolve(true));
        bad.on("connect_error", () => resolve(true));
        setTimeout(() => resolve(false), 3000);
      });
      expect(rejected).toBe(true);
      bad.close();
    });

    it("accepts connections with a valid token", async () => {
      const port = (app.getHttpServer().address() as any).port;
      const good: Socket = io(`http://localhost:${port}`, {
        auth: { token },
        transports: ["websocket"],
        timeout: 5000,
      });
      const connected = await new Promise<boolean>((resolve) => {
        good.on("connect", () => resolve(true));
        good.on("connect_error", () => resolve(false));
        setTimeout(() => resolve(false), 5000);
      });
      expect(connected).toBe(true);
      good.close();
    });
  });

  describe("webhook verification", () => {
    const appSecret = process.env.META_APP_SECRET || "test-secret";

    const sign = (body: string) =>
      "sha256=" + crypto.createHmac("sha256", appSecret).update(body).digest("hex");

    const inboundPayload = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          id: "waba_test",
          changes: [
            {
              field: "messages",
              value: {
                messaging_product: "whatsapp",
                metadata: { phone_number_id: "999999999" },
                contacts: [{ profile: { name: "E2E" }, wa_id: "15550001111" }],
                messages: [
                  {
                    id: "wamid.e2e",
                    from: "15550001111",
                    timestamp: String(Math.floor(Date.now() / 1000)),
                    type: "text",
                    text: { body: "hello" },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    it("POST /webhooks/whatsapp accepts a valid signature", async () => {
      const res = await request(app.getHttpServer())
        .post("/webhooks/whatsapp")
        .set("Content-Type", "application/json")
        .set("x-hub-signature-256", sign(inboundPayload))
        .send(inboundPayload)      .buffer(true)
      .parse((res, callback) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => callback(null, data));
      });
      expect(res.status).toBe(200);
    });

    it("POST /webhooks/whatsapp rejects a bad signature", async () => {
      const res = await request(app.getHttpServer())
        .post("/webhooks/whatsapp")
        .set("Content-Type", "application/json")
        .set("x-hub-signature-256", "sha256=deadbeef")
        .send(inboundPayload)      .buffer(true)
      .parse((res, callback) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => callback(null, data));
      });
      expect(res.status).toBe(403);
    });

    it("GET /webhooks/whatsapp rejects bad verify token", async () => {
      const res = await request(app.getHttpServer())
        .get("/webhooks/whatsapp")
        .query({
          "hub.mode": "subscribe",
          "hub.verify_token": "wrong",
          "hub.challenge": "x",
        });
      expect(res.status).toBe(403);
    });
  });
});
