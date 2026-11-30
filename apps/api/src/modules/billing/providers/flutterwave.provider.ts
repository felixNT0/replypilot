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

  async createCheckout(params: CheckoutParams): Promise<CheckoutResult> {
    if (!this.secretKey) throw new Error("Flutterwave is not configured");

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

    return { checkoutUrl: data.data.link, providerRef: txRef };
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

    if (payload.event === "charge.completed") {
      // Verify the transaction server-side before trusting it
      if (payload.data?.id) {
        const verifyRes = await fetch(
          `${FLUTTERWAVE_BASE}/transactions/${payload.data.id}/verify`,
          { headers: { Authorization: `Bearer ${this.secretKey}` } },
        );
        const verifyData = (await verifyRes.json()) as {
          status: string;
          data?: { status?: string; tx_ref?: string; customer?: { id?: number } };
        };
        if (
          verifyData.status !== "success" ||
          verifyData.data?.status !== "successful"
        ) {
          throw new Error("Flutterwave transaction verification failed");
        }
      }

      result.subscriptionEvent = {
        providerCustomerId:
          payload.data?.customer?.id?.toString() ??
          verifySafeCustomerId(payload),
        providerSubscriptionId: payload.data?.tx_ref,
        planKey: payload.data?.meta?.planKey,
        status: "ACTIVE",
        metadata: payload.data?.meta,
      };
    }

    return result;
  }
}

function verifySafeCustomerId(payload: {
  data?: { customer?: { id?: number } };
}): string | undefined {
  return payload.data?.customer?.id?.toString();
}
