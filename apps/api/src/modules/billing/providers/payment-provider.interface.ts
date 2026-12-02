export type BillingProviderName = "stripe" | "paystack" | "flutterwave";

export interface CheckoutParams {
  planKey: string;
  planName: string;
  amount: number; // smallest currency unit (cents / kobo)
  currency: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
  /** Existing provider-side plan id, if one was previously created */
  providerPlanId?: string;
}

export interface CheckoutResult {
  checkoutUrl: string;
  providerRef?: string;
  /** Provider-side recurring plan id created/used for this checkout */
  planRef?: string;
}

export interface WebhookEvent {
  /** Unique event id for idempotent processing */
  eventId: string;
  type: string;
  /** Normalized subscription lifecycle event */
  subscriptionEvent?: {
    providerCustomerId?: string;
    providerSubscriptionId?: string;
    planKey?: string;
    status: "ACTIVE" | "PAST_DUE" | "CANCELED" | "TRIALING";
    currentPeriodEnd?: Date;
    metadata?: Record<string, string>;
  };
}

export interface PaymentProvider {
  readonly name: BillingProviderName;
  isConfigured(): boolean;
  createCheckout(params: CheckoutParams): Promise<CheckoutResult>;
  /**
   * Verify and parse a webhook. Throws if signature is invalid.
   * rawBody must be the unparsed request body.
   */
  parseWebhook(
    rawBody: Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<WebhookEvent>;
  /**
   * Verify a completed checkout when the customer returns to the app —
   * fallback for when webhooks can't reach the server (e.g. localhost).
   * Returns null if the payment isn't completed.
   */
  verifyCheckout?(
    providerRef: string,
  ): Promise<{
    planKey?: string;
    providerCustomerId?: string;
    providerSubscriptionId?: string;
    metadata?: Record<string, string>;
  } | null>;
}
