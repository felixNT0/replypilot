"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageSkeleton } from "@/components/ui/page-loader";
import { getBusinesses } from "@/lib/business";

interface Business {
  id: string;
  name: string;
  description?: string;
  whatsappPhoneNumber?: string;
  whatsappBusinessId?: string;
  aiEnabled?: boolean;
  aiPersonality?: string;
  slaResponseMinutes?: number;
  createdAt: string;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchBusiness();
  }, [user, router]);

  const fetchBusiness = async () => {
    try {
      const businesses = await getBusinesses<Business>();
      if (businesses.length > 0) {
        setBusiness(businesses[0]);
      }
    } catch (error) {
      console.error("Failed to fetch business:", error);
      setError("Failed to load business settings");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBusiness = async () => {
    if (!business) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      await api.put(`/businesses/${business.id}`, {
        name: business.name,
        description: business.description,
        whatsappPhoneNumber: business.whatsappPhoneNumber,
        whatsappBusinessId: business.whatsappBusinessId,
        aiEnabled: business.aiEnabled,
        aiPersonality: business.aiPersonality,
        slaResponseMinutes: business.slaResponseMinutes ?? 15,
      });
      setMessage("Settings saved successfully!");
    } catch (error: any) {
      setError(error.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBusiness = async () => {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const newBusiness = await api.post<Business>("/businesses", {
        name: "My Business",
        description: "Business description",
      });
      setBusiness(newBusiness);
      setMessage("Business created successfully!");
    } catch (error: any) {
      setError(error.message || "Failed to create business");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PageSkeleton />;
  }

  return (
    <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
      <nav className="bg-whatsapp-white dark:bg-whatsapp-dark-card shadow-sm border-b border-whatsapp-border dark:border-whatsapp-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-whatsapp-green-dark dark:text-whatsapp-green">
                Settings
              </h1>
            </div>
            <div className="flex items-center space-x-4">
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
            Business Settings
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Configure your business profile and AI settings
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

        {!business ? (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-8 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border text-center">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              No Business Found
            </h3>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-6">
              Create your first business to get started with ReplyPilot
            </p>
            <Button onClick={handleCreateBusiness} disabled={saving}>
              {saving ? "Creating..." : "Create Business"}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Business Info */}
            <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
              <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
                Business Information
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Business Name
                  </label>
                  <Input
                    value={business.name}
                    onChange={(e) =>
                      setBusiness({ ...business, name: e.target.value })
                    }
                    placeholder="Your business name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Description
                  </label>
                  <textarea
                    value={business.description || ""}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        description: e.target.value,
                      })
                    }
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                    rows={3}
                    placeholder="Describe your business"
                  />
                </div>
              </div>
            </div>

            {/* WhatsApp Configuration */}
            <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
              <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
                WhatsApp Integration
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    WhatsApp Phone Number
                  </label>
                  <Input
                    value={business.whatsappPhoneNumber || ""}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        whatsappPhoneNumber: e.target.value,
                      })
                    }
                    placeholder="+1234567890"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    WhatsApp Business ID
                  </label>
                  <Input
                    value={business.whatsappBusinessId || ""}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        whatsappBusinessId: e.target.value,
                      })
                    }
                    placeholder="WhatsApp Business ID"
                  />
                </div>
              </div>
            </div>

            {/* AI Settings */}
            <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
              <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
                AI Configuration
              </h3>
              <div className="space-y-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={business.aiEnabled || false}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        aiEnabled: e.target.checked,
                      })
                    }
                    className="h-4 w-4 text-whatsapp-green border-whatsapp-border rounded focus:ring-whatsapp-green"
                  />
                  <label className="ml-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-text">
                    Enable AI Assistant
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    AI Personality
                  </label>
                  <select
                    value={business.aiPersonality || "friendly"}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        aiPersonality: e.target.value,
                      })
                    }
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="friendly">Friendly</option>
                    <option value="professional">Professional</option>
                    <option value="casual">Casual</option>
                    <option value="formal">Formal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
                    SLA Response Time (minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={business.slaResponseMinutes ?? 15}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        slaResponseMinutes: parseInt(e.target.value) || 15,
                      })
                    }
                    className="w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text"
                  />
                  <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                    Conversations unanswered longer than this are flagged as SLA breaches.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <Button onClick={handleUpdateBusiness} disabled={saving}>
                {saving ? "Saving..." : "Save Settings"}
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/dashboard")}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
