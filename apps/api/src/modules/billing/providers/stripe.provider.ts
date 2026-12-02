import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Stripe from "stripe";
import {
    CheckoutParams,
    CheckoutResult,
    PaymentProvider,
    WebhookEvent,
} from "./payment-provider.interface";

@Injectable()
export class StripeProvider implements PaymentProvider {
  readonly name = "stripe" as const;
  private readonly logger = new Logger(StripeProvider.name);
  private stripe?: Stripe;
  private webhookSecret?: string;

  constructor(private readonly config: ConfigService) {
    const key = this.config.get<string>("STRIPE_SECRET_KEY");
    this.webhookSecret = this.config.get<string>("STRIPE_WEBHOOK_SECRET");
    if (key) {
      this.stripe = new Stripe(key);
    }
  }

  isConfigured(): boolean {
    return !!this.stripe;
  }

  async createCheckout(params: CheckoutParams): Promise<CheckoutResult> {
    if (!this.stripe) throw new Error("Stripe is not configured");

    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          price_data: {
            currency: params.currency.toLowerCase(),
            product_data: { name: params.planName },
            unit_amount: params.amount,
            recurring: { interval: "month" },
          },
          quantity: 1,
        },
      ],
      customer_email: params.customerEmail,
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      metadata: params.metadata,
      subscription_data: { metadata: params.metadata },
    });

    return { checkoutUrl: session.url || "", providerRef: session.id };
  }

  async verifyCheckout(providerRef: string) {
    if (!this.stripe) return null;
    try {
      const session = await this.stripe.checkout.sessions.retrieve(providerRef);
      if (session.payment_status !== "paid") return null;
      return {
        planKey: session.metadata?.planKey,
        providerCustomerId:
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id,
        providerSubscriptionId:
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id,
        metadata: (session.metadata || {}) as Record<string, string>,
      };
    } catch {
      return null;
    }
  }

  async parseWebhook(
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookEvent> {
    if (!this.stripe || !this.webhookSecret) {
      throw new Error("Stripe webhook is not configured");
    }

    const signature = headers["stripe-signature"];
    const sig = Array.isArray(signature) ? signature[0] : signature;
    if (!sig) throw new Error("Missing stripe-signature header");

    const event = this.stripe.webhooks.constructEvent(
      rawBody,
      sig,
      this.webhookSecret,
    );

    const result: WebhookEvent = { eventId: event.id, type: event.type };

    const obj = event.data.object as Stripe.Subscription;
    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      result.subscriptionEvent = {
        providerCustomerId:
          typeof obj.customer === "string" ? obj.customer : obj.customer?.id,
        providerSubscriptionId: obj.id,
        planKey: obj.metadata?.planKey,
        status:
          event.type === "customer.subscription.deleted"
            ? "CANCELED"
            : obj.status === "past_due"
              ? "PAST_DUE"
              : obj.status === "trialing"
                ? "TRIALING"
                : "ACTIVE",
        currentPeriodEnd: (() => {
          const legacy = (obj as unknown as { current_period_end?: number })
            .current_period_end;
          const itemEnd = (
            obj.items?.data?.[0] as unknown as {
              current_period_end?: number;
            }
          )?.current_period_end;
          const ts = legacy ?? itemEnd;
          return ts ? new Date(ts * 1000) : undefined;
        })(),
        metadata: obj.metadata as Record<string, string>,
      };
    }
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      result.subscriptionEvent = {
        ...result.subscriptionEvent,
        providerCustomerId:
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id,
        providerSubscriptionId:
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id,
        planKey: session.metadata?.planKey,
        status: "ACTIVE",
        metadata: session.metadata as Record<string, string>,
      };
    }

    return result;
  }
}
