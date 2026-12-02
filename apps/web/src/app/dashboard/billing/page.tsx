"use client";

import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/page-loader";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { getBusinesses } from "@/lib/business";

type Plan = {
  id: string;
  key: string;
  displayName: string;
  description: string | null;
  priceMonthlyUsd: number;
  priceMonthlyNgn: number;
  maxContacts: number | null;
  maxBroadcastsPerMonth: number | null;
  maxTeamMembers: number | null;
  features: string[] | null;
  sortOrder: number;
};

type SubscriptionInfo = {
  subscription: {
    id: string;
    status: string;
    provider: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  } | null;
  effectivePlan: Plan | null;
  isPaying: boolean;
};

const PROVIDERS = [
  { id: "stripe", label: "Stripe", hint: "Cards · USD" },
  { id: "paystack", label: "Paystack", hint: "Cards · Bank · NGN" },
  { id: "flutterwave", label: "Flutterwave", hint: "Cards · Mobile money · NGN" },
] as const;

function formatPrice(usd: number, ngn: number, provider: string) {
  if (provider === "stripe") {
    return usd === 0 ? "Free" : `$${(usd / 100).toFixed(0)}/mo`;
  }
  return ngn === 0 ? "Free" : `₦${(ngn / 100).toLocaleString()}/mo`;
}

function BillingContent() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [noBusiness, setNoBusiness] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subInfo, setSubInfo] = useState<SubscriptionInfo | null>(null);
  const [provider, setProvider] = useState<string>("stripe");
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const checkoutHandled = useRef(false);
  const pendingVerify = useRef<{ provider: string; ref: string } | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  useEffect(() => {
    const status = searchParams.get("checkout");
    if (checkoutHandled.current) return;
    if (status === "success") {
      checkoutHandled.current = true;
      // Providers append their own ref params on redirect:
      // stripe -> session_id, paystack -> reference/trxref,
      // flutterwave -> transaction_id/tx_ref
      const ref =
        searchParams.get("session_id") ||
        searchParams.get("reference") ||
        searchParams.get("trxref") ||
        searchParams.get("transaction_id") ||
        searchParams.get("tx_ref");
      const stored = sessionStorage.getItem("billing_checkout");
      sessionStorage.removeItem("billing_checkout");
      const checkoutProvider = stored
        ? (JSON.parse(stored) as { provider?: string }).provider || provider
        : provider;

      // businessId isn't loaded yet at this point — stash the ref and let
      // the effect below run verification once load() finishes.
      if (ref) {
        pendingVerify.current = { provider: checkoutProvider, ref };
      } else {
        toast.success("Payment received! Your plan will activate shortly.");
        router.replace("/dashboard/billing");
      }
    } else if (status === "cancelled") {
      checkoutHandled.current = true;
      toast.info("Checkout cancelled — no charge was made.");
      router.replace("/dashboard/billing");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, toast, router]);

  const load = useCallback(async () => {
    try {
      const businesses = await getBusinesses();
      if (businesses.length === 0) {
        setNoBusiness(true);
        setLoading(false);
        return;
      }
      const bid = businesses[0].id;
      setBusinessId(bid);
      const [planList, sub] = await Promise.all([
        api.get<Plan[]>("/billing/plans"),
        api.get<SubscriptionInfo>(`/billing/businesses/${bid}/subscription`),
      ]);
      setPlans(planList);
      setSubInfo(sub);
    } catch (err: any) {
      toast.error(err.message || "Failed to load billing");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  // Verify-on-return: runs once businessId resolves (load() sets it)
  useEffect(() => {
    const pending = pendingVerify.current;
    if (!pending || !businessId) return;
    pendingVerify.current = null;

    (async () => {
      try {
        const result = await api.get<{ verified: boolean; planKey?: string }>(
          `/billing/businesses/${businessId}/verify-return?provider=${pending.provider}&ref=${encodeURIComponent(pending.ref)}`,
        );
        if (result.verified) {
          toast.success("Payment confirmed — your plan is now active!");
          await load();
        } else {
          toast.success("Payment received! Your plan will activate shortly.");
        }
      } catch {
        toast.success("Payment received! Your plan will activate shortly.");
      }
      router.replace("/dashboard/billing");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  const checkout = async (planKey: string) => {
    if (!businessId) return;
    setCheckingOut(planKey);
    try {
      const res = await api.post<{ checkoutUrl: string; providerRef?: string }>(
        `/billing/businesses/${businessId}/checkout`,
        { planKey, provider },
      );
      sessionStorage.setItem(
        "billing_checkout",
        JSON.stringify({ provider, planKey, providerRef: res.providerRef }),
      );
      window.location.href = res.checkoutUrl;
    } catch (err: any) {
      toast.error(err.message || "Checkout failed");
      setCheckingOut(null);
    }
  };

  const cancel = async () => {
    if (!businessId) return;
    setCancelling(true);
    try {
      await api.post(`/billing/businesses/${businessId}/cancel`);
      toast.success("Subscription will cancel at the end of the period");
      load();
    } catch (err: any) {
      toast.error(err.message || "Cancel failed");
    } finally {
      setCancelling(false);
    }
  };

  if (authLoading || loading) return <PageSkeleton />;

  if (noBusiness) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
          Billing & Plans
        </h1>
        <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-3 max-w-md mx-auto">
          You need a business before you can subscribe. Create one from the dashboard, then come back to pick a plan.
        </p>
        <Link
          href="/dashboard"
          className="inline-block mt-6 px-5 py-2.5 rounded-lg bg-whatsapp-green text-white text-sm font-semibold hover:bg-whatsapp-green-dark transition-colors"
        >
          Go to dashboard
        </Link>
      </div>
    );
  }

  const currentPlanKey = subInfo?.effectivePlan?.key || "free";
  const activeSub = subInfo?.subscription;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
          Billing & Plans
        </h1>
        <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
          Manage your ReplyPilot subscription
        </p>
      </div>

      {/* Current plan */}
      <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-xl border border-whatsapp-border dark:border-whatsapp-dark-border p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              Current plan
            </p>
            <p className="text-2xl font-bold text-whatsapp-green-dark dark:text-whatsapp-green">
              {subInfo?.effectivePlan?.displayName || "Free"}
            </p>
            {activeSub && (
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                Status: {activeSub.status}
                {activeSub.currentPeriodEnd &&
                  ` · Renews ${new Date(activeSub.currentPeriodEnd).toLocaleDateString()}`}
                {activeSub.cancelAtPeriodEnd && " · Cancels at period end"}
                {activeSub.provider && ` · via ${activeSub.provider}`}
              </p>
            )}
          </div>
          {subInfo?.isPaying && !activeSub?.cancelAtPeriodEnd && (
            <Button
              variant="outline"
              onClick={cancel}
              disabled={cancelling}
            >
              {cancelling ? "Cancelling..." : "Cancel subscription"}
            </Button>
          )}
        </div>
      </div>

      {/* Provider selector */}
      <div>
        <p className="text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
          Payment provider
        </p>
        <div className="flex flex-wrap gap-2">
          {PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProvider(p.id)}
              className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                provider === p.id
                  ? "border-whatsapp-green bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green"
                  : "border-whatsapp-border dark:border-whatsapp-dark-border text-whatsapp-gray dark:text-whatsapp-dark-secondary-text hover:border-whatsapp-green/50"
              }`}
            >
              {p.label}
              <span className="block text-xs opacity-70">{p.hint}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-2">
          Pick a plan below — the button shows which provider will handle the payment.
        </p>
      </div>

      {/* Plans grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {plans.length === 0 && (
          <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text col-span-full">
            Plans could not be loaded. Refresh the page or check your connection.
          </p>
        )}
        {plans.map((plan) => {
          const isCurrent = plan.key === currentPlanKey;
          const price = formatPrice(plan.priceMonthlyUsd, plan.priceMonthlyNgn, provider);
          const features = Array.isArray(plan.features) ? plan.features : [];
          return (
            <div
              key={plan.id}
              className={`rounded-xl border p-5 flex flex-col ${
                isCurrent
                  ? "border-whatsapp-green bg-whatsapp-green/5 dark:bg-whatsapp-green/10"
                  : "border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-white dark:bg-whatsapp-dark-card"
              }`}
            >
              <h3 className="font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
                {plan.displayName}
              </h3>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1 min-h-[2rem]">
                {plan.description}
              </p>
              <p className="text-2xl font-bold text-whatsapp-green-dark dark:text-whatsapp-green mt-2">
                {price}
              </p>
              <ul className="mt-4 space-y-1.5 flex-1">
                {features.map((f) => (
                  <li key={f} className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text flex gap-1.5">
                    <span className="text-whatsapp-green">✓</span> {f}
                  </li>
                ))}
              </ul>
              <Button
                className="w-full mt-5"
                variant={isCurrent ? "outline" : "default"}
                disabled={
                  isCurrent ||
                  plan.priceMonthlyUsd === 0 ||
                  checkingOut !== null
                }
                onClick={() => checkout(plan.key)}
              >
                {isCurrent
                  ? "Current plan"
                  : checkingOut === plan.key
                    ? "Redirecting..."
                    : plan.priceMonthlyUsd === 0
                      ? "Free plan"
                      : `Pay with ${PROVIDERS.find((p) => p.id === provider)?.label} — ${plan.displayName}`}
              </Button>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
        Payments are processed securely by the selected provider. You can
        cancel anytime — your plan stays active until the end of the billing
        period.
      </p>
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BillingContent />
    </Suspense>
  );
}
