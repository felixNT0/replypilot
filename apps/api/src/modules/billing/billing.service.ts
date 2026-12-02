import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { verifyBusinessAccess } from "../../common/access/business-access";
import { AuditService } from "../../common/audit/audit.service";
import { ConfigService } from "@nestjs/config";
import { BillingProviderName } from "./providers/payment-provider.interface";
import { StripeProvider } from "./providers/stripe.provider";
import { PaystackProvider } from "./providers/paystack.provider";
import { FlutterwaveProvider } from "./providers/flutterwave.provider";

const DEFAULT_PLANS = [
  {
    key: "free",
    displayName: "Free",
    description: "Get started with AI-assisted WhatsApp support",
    priceMonthlyUsd: 0,
    priceMonthlyNgn: 0,
    maxContacts: 100,
    maxBroadcastsPerMonth: 0,
    maxTeamMembers: 1,
    aiRepliesEnabled: true,
    sortOrder: 0,
    features: ["100 contacts", "1 team member", "AI auto-replies", "Community support"],
  },
  {
    key: "starter",
    displayName: "Starter",
    description: "For small teams getting serious about support",
    priceMonthlyUsd: 1900,
    priceMonthlyNgn: 2500000,
    maxContacts: 1000,
    maxBroadcastsPerMonth: 10,
    maxTeamMembers: 3,
    aiRepliesEnabled: true,
    sortOrder: 1,
    features: ["1,000 contacts", "3 team members", "10 broadcasts/mo", "Templates & auto-replies", "Email support"],
  },
  {
    key: "pro",
    displayName: "Pro",
    description: "For growing businesses that need scale",
    priceMonthlyUsd: 4900,
    priceMonthlyNgn: 7500000,
    maxContacts: 10000,
    maxBroadcastsPerMonth: 50,
    maxTeamMembers: 10,
    aiRepliesEnabled: true,
    sortOrder: 2,
    features: ["10,000 contacts", "10 team members", "50 broadcasts/mo", "Routing & segmentation", "Sentiment analysis", "Priority support"],
  },
  {
    key: "business",
    displayName: "Business",
    description: "Unlimited scale for larger operations",
    priceMonthlyUsd: 14900,
    priceMonthlyNgn: 20000000,
    maxContacts: null,
    maxBroadcastsPerMonth: null,
    maxTeamMembers: null,
    aiRepliesEnabled: true,
    sortOrder: 3,
    features: ["Unlimited contacts", "Unlimited team", "Unlimited broadcasts", "All features", "Dedicated support", "SLA"],
  },
];

@Injectable()
export class BillingService implements OnModuleInit {
  private readonly logger = new Logger(BillingService.name);
  private readonly providers: Record<BillingProviderName, StripeProvider | PaystackProvider | FlutterwaveProvider>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    stripe: StripeProvider,
    paystack: PaystackProvider,
    flutterwave: FlutterwaveProvider,
  ) {
    this.providers = { stripe, paystack, flutterwave };
  }

  async onModuleInit() {
    for (const plan of DEFAULT_PLANS) {
      await this.prisma.subscriptionPlan.upsert({
        where: { key: plan.key },
        update: {},
        create: plan,
      });
    }
    this.logger.log("Subscription plans seeded");
  }

  async listPlans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
  }

  async getSubscription(businessId: string, userId: string) {
    await verifyBusinessAccess(this.prisma, businessId, userId);
    const sub = await this.prisma.subscription.findUnique({
      where: { businessId },
      include: { plan: true },
    });
    const freePlan = await this.prisma.subscriptionPlan.findUnique({
      where: { key: "free" },
    });
    return {
      subscription: sub,
      effectivePlan: sub?.plan ?? freePlan,
      isPaying: !!sub && sub.status === "ACTIVE",
    };
  }

  async createCheckout(
    businessId: string,
    userId: string,
    planKey: string,
    providerName: BillingProviderName,
  ) {
    const membership = await verifyBusinessAccess(this.prisma, businessId, userId);
    if (membership.role === "AGENT") {
      throw new ForbiddenException("Only owners and admins can manage billing");
    }

    const provider = this.providers[providerName];
    if (!provider) {
      throw new BadRequestException(`Unknown payment provider: ${providerName}`);
    }
    if (!provider.isConfigured()) {
      throw new BadRequestException(
        `${providerName} is not configured on this server`,
      );
    }

    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { key: planKey },
    });
    if (!plan || !plan.isActive) {
      throw new NotFoundException("Plan not found");
    }
    if (plan.priceMonthlyUsd === 0 && plan.priceMonthlyNgn === 0) {
      throw new BadRequestException("Cannot checkout for the free plan");
    }

    const business = await this.prisma.business.findUnique({
      where: { id: businessId },
      include: { members: { where: { role: "OWNER" }, take: 1, include: { user: true } } },
    });
    const customerEmail = business?.members[0]?.user.email;

    const appUrl =
      this.config.get<string>("FRONTEND_URL") || "http://localhost:3000";
    const isNgn = providerName !== "stripe";
    const amount = isNgn ? plan.priceMonthlyNgn : plan.priceMonthlyUsd;
    const currency = isNgn ? "NGN" : "USD";

    const providerPlanIds = (plan.providerPlanIds ?? {}) as Record<string, string>;
    const result = await provider.createCheckout({
      planKey: plan.key,
      providerPlanId: providerPlanIds[providerName],
      planName: `${plan.displayName} — ReplyPilot`,
      amount,
      currency,
      customerEmail,
      successUrl: `${appUrl}/dashboard/billing?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${appUrl}/dashboard/billing?checkout=cancelled`,
      metadata: {
        businessId,
        planKey: plan.key,
        userId,
      },
    });

    if (result.planRef) {
      await this.prisma.subscriptionPlan.update({
        where: { id: plan.id },
        data: {
          providerPlanIds: {
            ...providerPlanIds,
            [providerName]: result.planRef,
          } as never,
        },
      });
    }

    this.audit.log({
      userId,
      businessId,
      action: "billing.checkout.created",
      resource: "Subscription",
      metadata: { planKey: plan.key, provider: providerName },
    });

    return result;
  }

  async handleWebhook(
    providerName: BillingProviderName,
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>,
  ) {
    const provider = this.providers[providerName];
    if (!provider?.isConfigured()) {
      throw new BadRequestException(`${providerName} webhook not configured`);
    }

    const event = await provider.parseWebhook(rawBody, headers);
    if (!event.subscriptionEvent) {
      return { received: true, ignored: true };
    }

    // Idempotency: record event, skip if already processed
    try {
      await this.prisma.paymentEvent.create({
        data: {
          provider: providerName,
          eventId: event.eventId,
          type: event.type,
          payload: event as never,
          processedAt: new Date(),
        },
      });
    } catch {
      const existing = await this.prisma.paymentEvent.findUnique({
        where: { eventId: event.eventId },
      });
      if (existing?.processedAt) {
        return { received: true, duplicate: true };
      }
    }

    const sub = event.subscriptionEvent;
    let businessId = sub.metadata?.businessId;

    if (!businessId && sub.providerCustomerId) {
      // Recurring provider charges (e.g. Flutterwave payment plans) don't
      // carry our metadata — resolve the business from the stored
      // provider customer id instead.
      const existing = await this.prisma.subscription.findFirst({
        where: {
          provider: providerName,
          providerCustomerId: sub.providerCustomerId,
        },
      });
      businessId = existing?.businessId;
    }

    if (!businessId) {
      this.logger.warn(`Webhook ${event.eventId} missing businessId metadata`);
      return { received: true, warning: "missing businessId" };
    }

    const plan = sub.planKey
      ? await this.prisma.subscriptionPlan.findUnique({
          where: { key: sub.planKey },
        })
      : null;

    await this.applySubscriptionState({
      businessId,
      planKey: sub.planKey,
      provider: providerName,
      providerCustomerId: sub.providerCustomerId,
      providerSubscriptionId: sub.providerSubscriptionId,
      status: sub.status,
      currentPeriodEnd: sub.currentPeriodEnd,
    });

    this.audit.log({
      businessId,
      action: `billing.webhook.${sub.status.toLowerCase()}`,
      resource: "Subscription",
      resourceId: sub.providerSubscriptionId,
      metadata: { provider: providerName, eventType: event.type },
    });

    this.logger.log(
      `Webhook processed: ${providerName} ${event.type} -> ${sub.status} for business ${businessId}`,
    );
    return { received: true };
  }

  async cancelSubscription(businessId: string, userId: string) {
    const membership = await verifyBusinessAccess(this.prisma, businessId, userId);
    if (membership.role === "AGENT") {
      throw new ForbiddenException("Only owners and admins can manage billing");
    }

    const sub = await this.prisma.subscription.findUnique({
      where: { businessId },
    });
    if (!sub || sub.status === "CANCELED") {
      throw new NotFoundException("No active subscription to cancel");
    }

    await this.prisma.subscription.update({
      where: { businessId },
      data: { cancelAtPeriodEnd: true },
    });

    this.audit.log({
      userId,
      businessId,
      action: "billing.subscription.cancel_scheduled",
      resource: "Subscription",
      resourceId: sub.id,
    });

    return { message: "Subscription will cancel at period end" };
  }

  /**
   * Verify-on-return fallback: when the customer lands back on the
   * billing page after checkout, confirm the payment directly with the
   * provider and activate the subscription — covers environments where
   * webhooks can't reach the API (localhost, firewall, etc.).
   */
  async verifyReturnCheckout(
    businessId: string,
    userId: string,
    providerName: BillingProviderName,
    providerRef: string,
  ) {
    await verifyBusinessAccess(this.prisma, businessId, userId);

    const provider = this.providers[providerName];
    if (!provider?.verifyCheckout) {
      throw new BadRequestException(
        `${providerName} does not support return verification`,
      );
    }

    const result = await provider.verifyCheckout(providerRef);
    if (!result) {
      return { verified: false };
    }

    const planKey = result.planKey || result.metadata?.planKey;

    await this.applySubscriptionState({
      businessId,
      planKey,
      provider: providerName,
      providerCustomerId: result.providerCustomerId,
      providerSubscriptionId: result.providerSubscriptionId,
      status: "ACTIVE",
    });

    this.audit.log({
      userId,
      businessId,
      action: "billing.checkout.verified_on_return",
      resource: "Subscription",
      metadata: { provider: providerName, planKey },
    });

    return { verified: true, planKey };
  }

  private async applySubscriptionState(sub: {
    businessId: string;
    planKey?: string;
    provider: BillingProviderName;
    providerCustomerId?: string;
    providerSubscriptionId?: string;
    status: "ACTIVE" | "PAST_DUE" | "CANCELED" | "TRIALING";
    currentPeriodEnd?: Date;
  }) {
    const plan = sub.planKey
      ? await this.prisma.subscriptionPlan.findUnique({
          where: { key: sub.planKey },
        })
      : null;

    const periodEnd =
      sub.currentPeriodEnd ??
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.subscription.upsert({
      where: { businessId: sub.businessId },
      create: {
        businessId: sub.businessId,
        planId:
          plan?.id ??
          (
            await this.prisma.subscriptionPlan.findUniqueOrThrow({
              where: { key: "free" },
            })
          ).id,
        provider: sub.provider,
        providerCustomerId: sub.providerCustomerId,
        providerSubscriptionId: sub.providerSubscriptionId,
        status: sub.status,
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
      },
      update: {
        provider: sub.provider,
        providerCustomerId: sub.providerCustomerId,
        providerSubscriptionId: sub.providerSubscriptionId,
        status: sub.status,
        ...(plan ? { planId: plan.id } : {}),
        currentPeriodEnd: periodEnd,
        ...(sub.status === "CANCELED" ? { cancelAtPeriodEnd: true } : {}),
      },
    });
  }

  async getPlanLimits(businessId: string) {
    const sub = await this.prisma.subscription.findUnique({
      where: { businessId },
      include: { plan: true },
    });
    const plan =
      sub?.status === "ACTIVE" || sub?.status === "TRIALING"
        ? sub.plan
        : await this.prisma.subscriptionPlan.findUnique({ where: { key: "free" } });
    return plan;
  }
}
