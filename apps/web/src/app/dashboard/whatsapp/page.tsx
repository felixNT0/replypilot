"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface WhatsAppAccount {
  id: string;
  phoneNumberId: string;
  businessAccountId: string;
  apiVersion: string;
  isActive: boolean;
  accessToken?: string;
  hasCredentials?: boolean;
}

const emptyForm = {
  phoneNumberId: "",
  businessAccountId: "",
  accessToken: "",
  verifyToken: "",
  apiVersion: "v20.0",
};

export default function WhatsAppConfigPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [account, setAccount] = useState<WhatsAppAccount | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      fetchBusiness();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, router]);

  const fetchBusiness = async () => {
    try {
      const businesses = await api.get<any[]>("/businesses");
      if (businesses.length > 0) {
        setBusinessId(businesses[0].id);
        fetchAccount(businesses[0].id);
      }
    } catch (err) {
      console.error("Failed to fetch businesses:", err);
    } finally {
      setPageLoading(false);
    }
  };

  const fetchAccount = async (bid: string) => {
    try {
      const data = await api.get<WhatsAppAccount>(
        `/businesses/${bid}/whatsapp/account`,
      );
      setAccount(data);
      setForm((f) => ({
        ...f,
        phoneNumberId: data.phoneNumberId || "",
        businessAccountId: data.businessAccountId || "",
        apiVersion: data.apiVersion || "v20.0",
      }));
    } catch {
      setAccount(null);
    }
  };

  const handleConnect = async () => {
    if (!businessId) return;
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const payload: Record<string, string> = {
        phoneNumberId: form.phoneNumberId,
        businessAccountId: form.businessAccountId,
        apiVersion: form.apiVersion,
      };
      if (form.accessToken) payload.accessToken = form.accessToken;
      if (form.verifyToken) payload.verifyToken = form.verifyToken;

      const method = account ? "put" : "post";
      const data = await api[method]<WhatsAppAccount>(
        `/businesses/${businessId}/whatsapp/account`,
        payload,
      );
      setAccount(data);
      setMessage(
        account
          ? "WhatsApp account updated successfully."
          : "WhatsApp account connected successfully.",
      );
      toast.success(
        account
          ? "WhatsApp account updated"
          : "WhatsApp account connected",
      );
    } catch (err: any) {
      setError(err.message || "Failed to save WhatsApp account");
      toast.error(err.message || "Failed to save WhatsApp account");
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!businessId) return;
    setLoading(true);
    setError("");
    try {
      await api.delete(`/businesses/${businessId}/whatsapp/account`);
      setAccount(null);
      setForm(emptyForm);
      setMessage("WhatsApp account disconnected.");
      toast.success("WhatsApp account disconnected");
    } catch (err: any) {
      setError(err.message || "Failed to disconnect");
      toast.error(err.message || "Failed to disconnect");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || pageLoading || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
      <nav className="bg-whatsapp-white dark:bg-whatsapp-dark-card shadow-sm border-b border-whatsapp-border dark:border-whatsapp-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push("/dashboard")}
                className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-text hover:text-whatsapp-green dark:hover:text-whatsapp-green transition-colors"
              >
                ← Back to Dashboard
              </button>
              <h1 className="text-xl font-bold text-whatsapp-green-dark dark:text-whatsapp-green">
                WhatsApp Configuration
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                {user?.email}
              </span>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
            WhatsApp Business Integration
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Connect your WhatsApp Business account to send and receive messages
          </p>
        </div>

        {message && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="space-y-6">
          {/* Connection Status */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Connection Status
            </h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  WhatsApp Business API
                </p>
                <p
                  className={`text-sm font-medium ${
                    account?.isActive
                      ? "text-whatsapp-green-dark dark:text-whatsapp-green"
                      : "text-whatsapp-gray dark:text-whatsapp-dark-secondary-text"
                  }`}
                >
                  {account?.isActive
                    ? `Connected — ${account.phoneNumberId}`
                    : "Not connected"}
                </p>
              </div>
              {account && (
                <Button
                  variant="outline"
                  onClick={handleDisconnect}
                  disabled={loading}
                >
                  Disconnect
                </Button>
              )}
            </div>
          </div>

          {/* Account Credentials */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              {account ? "Update Credentials" : "Connect Account"}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Phone Number ID *
                </label>
                <Input
                  value={form.phoneNumberId}
                  onChange={(e) =>
                    setForm({ ...form, phoneNumberId: e.target.value })
                  }
                  placeholder="e.g. 123456789012345"
                  className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary border-whatsapp-border dark:border-whatsapp-dark-border"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Business Account ID *
                </label>
                <Input
                  value={form.businessAccountId}
                  onChange={(e) =>
                    setForm({ ...form, businessAccountId: e.target.value })
                  }
                  placeholder="e.g. 987654321098765"
                  className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary border-whatsapp-border dark:border-whatsapp-dark-border"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Access Token{" "}
                  {account?.hasCredentials ? "(leave blank to keep)" : "*"}
                </label>
                <Input
                  type="password"
                  value={form.accessToken}
                  onChange={(e) =>
                    setForm({ ...form, accessToken: e.target.value })
                  }
                  placeholder={
                    account?.hasCredentials
                      ? `Current: ${account.accessToken}`
                      : "Permanent access token"
                  }
                  className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary border-whatsapp-border dark:border-whatsapp-dark-border"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  API Version
                </label>
                <Input
                  value={form.apiVersion}
                  onChange={(e) =>
                    setForm({ ...form, apiVersion: e.target.value })
                  }
                  placeholder="v20.0"
                  className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary border-whatsapp-border dark:border-whatsapp-dark-border"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Verify Token (for webhook verification)
                </label>
                <Input
                  value={form.verifyToken}
                  onChange={(e) =>
                    setForm({ ...form, verifyToken: e.target.value })
                  }
                  placeholder="A secret string you choose"
                  className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary border-whatsapp-border dark:border-whatsapp-dark-border"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Button
                onClick={handleConnect}
                disabled={
                  loading ||
                  !form.phoneNumberId ||
                  !form.businessAccountId ||
                  (!account?.hasCredentials && !form.accessToken)
                }
              >
                {loading
                  ? "Saving..."
                  : account
                    ? "Update Account"
                    : "Connect Account"}
              </Button>
            </div>
          </div>

          {/* Configuration Instructions */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Setup Instructions
            </h3>
            <div className="space-y-4 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              <div>
                <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
                  1. Get API Credentials
                </h4>
                <p>
                  In the{" "}
                  <a
                    href="https://developers.facebook.com/docs/whatsapp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-whatsapp-green-dark dark:text-whatsapp-green hover:underline"
                  >
                    Meta for Developers
                  </a>{" "}
                  portal, create a WhatsApp Business app, add a phone number,
                  and generate a permanent access token.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
                  2. Configure Webhook
                </h4>
                <p>
                  Set the webhook callback URL to your API endpoint and use
                  your verify token:
                </p>
                <code className="block mt-2 bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary px-3 py-2 rounded text-xs">
                  https://your-domain.com/webhooks/whatsapp
                </code>
                <p className="mt-2">
                  Subscribe to the <code>messages</code> field to receive
                  inbound messages.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
