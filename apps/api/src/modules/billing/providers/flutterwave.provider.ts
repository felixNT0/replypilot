import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
    CheckoutParams,
    CheckoutResult,
    PaymentProvider,
    WebhookEvent,
} from "./payment-provider.interface";

const FLUTTERWAVE_BASE = "https://api.flutterwave.com/v3";

@Injectable()
export class FlutterwaveProvider implements PaymentProvider {
  readonly name = "flutterwave" as const;
  private readonly logger = new Logger(FlutterwaveProvider.name);
  private secretKey?: string;
  private webhookHash?: string;

  constructor(private readonly config: ConfigService) {
    this.secretKey = this.config.get<string>("FLUTTERWAVE_SECRET_KEY");
    this.webhookHash = this.config.get<string>("FLUTTERWAVE_WEBHOOK_HASH");
  }

  isConfigured(): boolean {
    return !!this.secretKey;
  }

  private async ensurePaymentPlan(
    params: CheckoutParams,
  ): Promise<{ id: number; token: string }> {
    if (params.providerPlanId) {
      return { id: Number(params.providerPlanId), token: "" };
    }
    const res = await fetch(`${FLUTTERWAVE_BASE}/payment-plans`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: params.planName,
        amount: params.amount / 100, // major units
        currency: params.currency.toUpperCase(),
        interval: "monthly",
      }),
    });
    const data = (await res.json()) as {
      status: string;
      message: string;
      data?: { id: number; plan_token: string };
    };
    if (data.status !== "success" || !data.data) {
      throw new Error(`Flutterwave plan creation failed: ${data.message}`);
    }
    return { id: data.data.id, token: data.data.plan_token };
  }

  async createCheckout(params: CheckoutParams): Promise<CheckoutResult> {
    if (!this.secretKey) throw new Error("Flutterwave is not configured");

    const plan = await this.ensurePaymentPlan(params);

    const txRef = `rp-${params.metadata.businessId}-${Date.now()}`;
    const res = await fetch(`${FLUTTERWAVE_BASE}/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tx_ref: txRef,
        amount: params.amount / 100, // flutterwave expects major units
        currency: params.currency.toUpperCase(),
        redirect_url: params.successUrl,
        payment_plan: plan.id, // subscribes the customer to recurring billing
        customer: { email: params.customerEmail },
        customizations: {
          title: "ReplyPilot",
          description: params.planName,
        },
        meta: params.metadata,
      }),
    });

    const data = (await res.json()) as {
      status: string;
      message: string;
      data?: { link: string };
    };

    if (data.status !== "success" || !data.data?.link) {
      this.logger.error(`Flutterwave initialize failed: ${data.message}`);
      throw new Error(`Flutterwave checkout failed: ${data.message}`);
    }

    return {
      checkoutUrl: data.data.link,
      providerRef: txRef,
      planRef: String(plan.id),
    };
  }

  async verifyCheckout(providerRef: string) {
    if (!this.secretKey) return null;
    try {
      const res = await fetch(
        `${FLUTTERWAVE_BASE}/transactions/${encodeURIComponent(providerRef)}/verify`,
        { headers: { Authorization: `Bearer ${this.secretKey}` } },
      );
      const data = (await res.json()) as {
        status: string;
        data?: {
          status?: string;
          tx_ref?: string;
          meta?: Record<string, string>;
          customer?: { id?: number };
        };
      };
      if (data.status !== "success" || data.data?.status !== "successful") {
        return null;
      }
      const meta = data.data?.meta || {};
      return {
        planKey: meta.planKey,
        providerCustomerId:
          data.data?.customer?.id != null
            ? String(data.data.customer.id)
            : undefined,
        providerSubscriptionId: data.data?.tx_ref,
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
    if (!this.secretKey || !this.webhookHash) {
      throw new Error("Flutterwave webhook is not configured");
    }

    const hash = headers["verif-hash"];
    const h = Array.isArray(hash) ? hash[0] : hash;
    if (h !== this.webhookHash) {
      throw new Error("Invalid Flutterwave webhook hash");
    }

    const payload = JSON.parse(rawBody.toString("utf8")) as {
      event: string;
      data: {
        id?: number;
        tx_ref?: string;
        flw_ref?: string;
        customer?: { id?: number };
        meta?: Record<string, string>;
        payment_type?: string;
      };
    };

    const eventId = `${payload.event}:${payload.data?.id ?? payload.data?.tx_ref}`;
    const result: WebhookEvent = { eventId, type: payload.event };

    const isCancelEvent = /cancel/i.test(payload.event);
    const isCharge = payload.event === "charge.completed";

    if (isCharge || isCancelEvent) {
      let verifiedCustomerId: number | undefined;
      // Verify the transaction server-side before trusting it
      if (isCharge && payload.data?.id) {
        const verifyRes = await fetch(
          `${FLUTTERWAVE_BASE}/transactions/${payload.data.id}/verify`,
          { headers: { Authorization: `Bearer ${this.secretKey}` } },
        );
        const verifyData = (await verifyRes.json()) as {
          status: string;
          data?: {
            status?: string;
            tx_ref?: string;
            customer?: { id?: number };
          };
        };
        if (
          verifyData.status !== "success" ||
          verifyData.data?.status !== "successful"
        ) {
          throw new Error("Flutterwave transaction verification failed");
        }
        verifiedCustomerId = verifyData.data?.customer?.id;
      }

      result.subscriptionEvent = {
        providerCustomerId:
          verifiedCustomerId?.toString() ??
          payload.data?.customer?.id?.toString(),
        providerSubscriptionId:
          payload.data?.tx_ref ?? payload.data?.id?.toString(),
        planKey: payload.data?.meta?.planKey,
        status: isCancelEvent ? "CANCELED" : "ACTIVE",
        metadata: payload.data?.meta,
      };
    }

    return result;
  }
}

