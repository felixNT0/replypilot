"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function CreateBusinessPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    industry: "",
    address: "",
    contactInfo: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/businesses", formData);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to create business");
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
    <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg p-4">
      <div className="max-w-2xl w-full space-y-8 p-8 bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-xl shadow-lg border border-whatsapp-border dark:border-whatsapp-dark-border">
        <div>
          <h2 className="text-3xl font-extrabold text-whatsapp-gray dark:text-whatsapp-dark-text text-center">
            Create Your Business
          </h2>
          <p className="mt-2 text-center text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Set up your business profile to get started with ReplyPilot
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1"
              >
                Business Name *
              </label>
              <Input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Your business name"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1"
              >
                Description
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                rows={3}
                placeholder="Describe your business"
              />
            </div>

            <div>
              <label
                htmlFor="industry"
                className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1"
              >
                Industry
              </label>
              <Input
                id="industry"
                name="industry"
                type="text"
                value={formData.industry}
                onChange={(e) =>
                  setFormData({ ...formData, industry: e.target.value })
                }
                placeholder="e.g., E-commerce, Healthcare, Education"
              />
            </div>

            <div>
              <label
                htmlFor="address"
                className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1"
              >
                Address
              </label>
              <Input
                id="address"
                name="address"
                type="text"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                placeholder="Business address"
              />
            </div>

            <div>
              <label
                htmlFor="contactInfo"
                className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1"
              >
                Contact Information
              </label>
              <Input
                id="contactInfo"
                name="contactInfo"
                type="text"
                value={formData.contactInfo}
                onChange={(e) =>
                  setFormData({ ...formData, contactInfo: e.target.value })
                }
                placeholder="Phone, email, or other contact info"
              />
            </div>
          </div>

          <div className="flex gap-4">
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? "Creating..." : "Create Business"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
