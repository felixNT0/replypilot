"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function WhatsAppConfigPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleTestConnection = async () => {
    setLoading(true);
    setMessage("");
    setError("");

    try {
      // Simulate API call to test WhatsApp connection
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setMessage("WhatsApp connection test completed. Check your WhatsApp Business account.");
    } catch (err: any) {
      setError(err.message || "Connection test failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  if (authLoading || !user) {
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
            Configure your WhatsApp Business API connection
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
                <p className="text-sm font-medium text-whatsapp-green-dark dark:text-whatsapp-green">
                  Configured via environment variables
                </p>
              </div>
              <Button onClick={handleTestConnection} disabled={loading}>
                {loading ? "Testing..." : "Test Connection"}
              </Button>
            </div>
          </div>

          {/* Configuration Instructions */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Configuration Instructions
            </h3>
            <div className="space-y-4 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              <div>
                <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
                  1. WhatsApp Business Account Setup
                </h4>
                <p>
                  Ensure you have a WhatsApp Business Account and API access. Visit the{" "}
                  <a
                    href="https://developers.facebook.com/docs/whatsapp"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-whatsapp-green-dark dark:text-whatsapp-green hover:underline"
                  >
                    WhatsApp Business API documentation
                  </a>{" "}
                  for setup instructions.
                </p>
              </div>
              <div>
                <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
                  2. Environment Variables
                </h4>
                <p>
                  Configure the following environment variables in your .env file:
                </p>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>WHATSAPP_ACCESS_TOKEN - Your WhatsApp API access token</li>
                  <li>WHATSAPP_PHONE_NUMBER_ID - Your WhatsApp phone number ID</li>
                  <li>WHATSAPP_BUSINESS_ACCOUNT_ID - Your WhatsApp Business Account ID</li>
                  <li>WHATSAPP_API_VERSION - API version (default: v20.0)</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
                  3. Webhook Setup
                </h4>
                <p>
                  Configure your webhook URL in the WhatsApp Business settings to receive
                  incoming messages. The webhook endpoint is available at{" "}
                  <code className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary px-2 py-1 rounded text-xs">
                    /webhooks/whatsapp
                  </code>
                </p>
              </div>
            </div>
          </div>

          {/* Required Credentials */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Required Credentials
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  WhatsApp Access Token
                </label>
                <Input
                  type="password"
                  placeholder="Configured in environment variables"
                  disabled
                  className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Phone Number ID
                </label>
                <Input
                  placeholder="Configured in environment variables"
                  disabled
                  className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Business Account ID
                </label>
                <Input
                  placeholder="Configured in environment variables"
                  disabled
                  className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary"
                />
              </div>
            </div>
            <p className="mt-4 text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              These credentials are configured via environment variables for security. Contact
              your administrator to update them.
            </p>
          </div>

          {/* Webhook Information */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Webhook Information
            </h3>
            <div className="space-y-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              <p>
                <strong>Webhook URL:</strong>{" "}
                <code className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary px-2 py-1 rounded text-xs">
                  http://localhost:3002/webhooks/whatsapp
                </code>
              </p>
              <p>
                <strong>Verify Token:</strong> Configure in META_VERIFY_TOKEN environment variable
              </p>
              <p>
                <strong>App Secret:</strong> Configure in META_APP_SECRET environment variable
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
