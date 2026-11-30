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

@Injectable()
export class PaystackProvider implements PaymentProvider {
  readonly name = "paystack" as const;
  private readonly logger = new Logger(PaystackProvider.name);
  private secretKey?: string;

  constructor(private readonly config: ConfigService) {
    this.secretKey = this.config.get<string>("PAYSTACK_SECRET_KEY");
  }

  isConfigured(): boolean {
    return !!this.secretKey;
  }

  async createCheckout(params: CheckoutParams): Promise<CheckoutResult> {
    if (!this.secretKey) throw new Error("Paystack is not configured");

    // Paystack subscriptions are initialized via the transaction/initialize
    // endpoint with a plan code, or via payment page link. We use the
    // payment-page style initialize call which returns an authorization_url.
    const res = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: params.customerEmail || "customer@example.com",
        amount: params.amount, // kobo
        currency: params.currency.toUpperCase(),
        callback_url: params.successUrl,
        metadata: {
          ...params.metadata,
          custom_fields: [
            { display_name: "Plan", variable_name: "plan", value: params.planKey },
          ],
        },
      }),
    });

    const data = (await res.json()) as {
      status: boolean;
      message: string;
      data?: { authorization_url: string; reference: string };
    };

    if (!data.status || !data.data) {
      this.logger.error(`Paystack initialize failed: ${data.message}`);
      throw new Error(`Paystack checkout failed: ${data.message}`);
    }

    return {
      checkoutUrl: data.data.authorization_url,
      providerRef: data.data.reference,
    };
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
        customer?: { customer_code?: string; email?: string };
        metadata?: Record<string, string>;
        plan?: string;
        subscription_code?: string;
      };
    };

    const eventId = `${payload.data?.id ?? payload.data?.reference ?? "unknown"}-${Date.now()}`;
    // Paystack doesn't send a unique event id in all payloads; use reference+event
    const stableId = `${payload.event}:${payload.data?.reference ?? payload.data?.id}`;

    const result: WebhookEvent = {
      eventId: stableId || eventId,
      type: payload.event,
    };

    if (
      payload.event === "charge.success" ||
      payload.event === "subscription.create" ||
      payload.event === "subscription.disable" ||
      payload.event === "invoice.payment_failed"
    ) {
      const status =
        payload.event === "subscription.disable" ||
        payload.event === "invoice.payment_failed"
          ? payload.event === "invoice.payment_failed"
            ? "PAST_DUE"
            : "CANCELED"
          : "ACTIVE";

      result.subscriptionEvent = {
        providerCustomerId: payload.data?.customer?.customer_code,
        providerSubscriptionId:
          payload.data?.subscription_code || payload.data?.reference,
        planKey: payload.data?.metadata?.planKey || payload.data?.plan,
        status,
        metadata: payload.data?.metadata,
      };
    }

    return result;
  }
}
