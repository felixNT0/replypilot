import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as crypto from "crypto";
import {
    CheckoutParams,
    CheckoutResult,
    PaymentProvider,
    WebhookEvent,
} from "./payment-provider.interface";

const PAYSTACK_BASE = "https://api.paystack.co";

interface PaystackCustomer {
  customer_code: string;
  email: string;
  metadata?: Record<string, string>;
}

@Injectable()
export class PaystackProvider implements PaymentProvider {
  readonly name = "paystack" as const;
  private readonly logger = new Logger(PaystackProvider.name);
  private secretKey?: string;
  /** planKey -> paystack plan_code cache */
  private readonly planCodes = new Map<string, string>();

  constructor(private readonly config: ConfigService) {
    this.secretKey = this.config.get<string>("PAYSTACK_SECRET_KEY");
  }

  isConfigured(): boolean {
    return !!this.secretKey;
  }

  private async api<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${PAYSTACK_BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
    });
    const data = (await res.json()) as { status: boolean; message: string } & T;
    if (!data.status) {
      throw new Error(`Paystack API error: ${data.message}`);
    }
    return data;
  }

  private async findOrCreateCustomer(
    email: string,
    metadata: Record<string, string>,
  ): Promise<PaystackCustomer> {
    // Reuse an existing customer with this email if present
    const list = await this.api<{ data: PaystackCustomer[] }>(
      `/customer?email=${encodeURIComponent(email)}&perPage=1`,
    );
    if (list.data?.length) {
      return list.data[0];
    }
    const created = await this.api<{ data: PaystackCustomer }>(
      "/customer",
      {
        method: "POST",
        body: JSON.stringify({
          email,
          first_name: metadata.businessName || "ReplyPilot",
          metadata,
        }),
      },
    );
    return created.data;
  }

  private async ensurePlan(
    planKey: string,
    planName: string,
    amountKobo: number,
  ): Promise<string> {
    const cached = this.planCodes.get(planKey);
    if (cached) return cached;

    const created = await this.api<{ data: { plan_code: string } }>(
      "/plan",
      {
        method: "POST",
        body: JSON.stringify({
          name: `ReplyPilot ${planName} (monthly)`,
          interval: "monthly",
          amount: amountKobo,
        }),
      },
    );
    this.planCodes.set(planKey, created.data.plan_code);
    return created.data.plan_code;
  }

  async createCheckout(params: CheckoutParams): Promise<CheckoutResult> {
    if (!this.secretKey) throw new Error("Paystack is not configured");

    const customer = await this.findOrCreateCustomer(
      params.customerEmail || "customer@example.com",
      {
        ...params.metadata,
        planKey: params.planKey,
      },
    );

    const planCode = await this.ensurePlan(
      params.planKey,
      params.planName,
      params.amount,
    );

    // Paystack's /subscription endpoint requires the customer to already
    // hold a saved card authorization — new customers get
    // "customer has no saved authorizations". The reliable recurring flow
    // is transaction initialize with `plan`: the first successful charge
    // captures the card mandate and Paystack creates the subscription
    // automatically for future renewals.
    const tx = await this.api<{
      data: {
        authorization_url: string;
        reference: string;
        access_code: string;
      };
    }>("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: params.customerEmail,
        amount: params.amount, // kobo
        plan: planCode,
        callback_url: params.successUrl,
        metadata: {
          ...params.metadata,
          planKey: params.planKey,
          paystack_customer_code: customer.customer_code,
        },
      }),
    });

    return {
      checkoutUrl: tx.data.authorization_url,
      providerRef: tx.data.reference,
    };
  }

  async verifyCheckout(providerRef: string) {
    if (!this.secretKey) return null;
    try {
      const res = await fetch(
        `${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(providerRef)}`,
        { headers: { Authorization: `Bearer ${this.secretKey}` } },
      );
      const data = (await res.json()) as {
        status: boolean;
        data?: {
          status?: string;
          metadata?: Record<string, string>;
          plan?: string | { plan_code?: string };
          customer?: { customer_code?: string };
          subscription_code?: string;
        };
      };
      if (!data.status || data.data?.status !== "success") return null;
      const meta = data.data.metadata || {};
      return {
        planKey: meta.planKey,
        providerCustomerId: data.data.customer?.customer_code,
        providerSubscriptionId: data.data.subscription_code,
        metadata: meta,
      };
    } catch {
      return null;
    }
  }

  async parseWebhook(
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookEvent> {
    if (!this.secretKey) throw new Error("Paystack is not configured");

    const signature = headers["x-paystack-signature"];
    const sig = Array.isArray(signature) ? signature[0] : signature;
    if (!sig) throw new Error("Missing x-paystack-signature header");

    const expected = crypto
      .createHmac("sha512", this.secretKey)
      .update(rawBody)
      .digest("hex");

    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new Error("Invalid Paystack webhook signature");
    }

    const payload = JSON.parse(rawBody.toString("utf8")) as {
      event: string;
      data: {
        id?: number;
        reference?: string;
        subscription_code?: string;
        customer?: {
          customer_code?: string;
          email?: string;
          metadata?: Record<string, string>;
        };
        plan?: { plan_code?: string; name?: string } | string;
        metadata?: Record<string, string>;
      };
    };

    const meta =
      payload.data?.customer?.metadata || payload.data?.metadata || {};
    const stableId = `${payload.event}:${
      payload.data?.subscription_code ||
      payload.data?.reference ||
      payload.data?.id ||
      "unknown"
    }`;

    const result: WebhookEvent = {
      eventId: stableId,
      type: payload.event,
    };

    const lifecycleEvents = new Set([
      "subscription.create",
      "subscription.disable",
      "subscription.not_renew",
      "invoice.create",
      "invoice.update",
      "invoice.payment_failed",
      "invoice.payment_success",
      "charge.success",
    ]);

    if (lifecycleEvents.has(payload.event)) {
      const status =
        payload.event === "subscription.disable" ||
        payload.event === "subscription.not_renew"
          ? "CANCELED"
          : payload.event === "invoice.payment_failed"
            ? "PAST_DUE"
            : "ACTIVE";

      result.subscriptionEvent = {
        providerCustomerId: payload.data?.customer?.customer_code,
        providerSubscriptionId:
          payload.data?.subscription_code || payload.data?.reference,
        planKey: meta.planKey,
        status,
        metadata: meta,
      };
    }

    return result;
  }
}
