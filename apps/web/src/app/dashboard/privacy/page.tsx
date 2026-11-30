"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface PrivacySetting {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: "data_retention" | "consent" | "encryption" | "access_control";
}

interface DataRequest {
  id: string;
  type: "export" | "delete" | "rectify";
  contactId: string;
  contactName: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  requestedAt: string;
  completedAt?: string;
}

export default function PrivacyPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [settings, setSettings] = useState<PrivacySetting[]>([]);
  const [dataRequests, setDataRequests] = useState<DataRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newRequest, setNewRequest] = useState({
    type: "export" as "export" | "delete" | "rectify",
    contactId: "",
    contactName: "",
  });

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchBusinesses();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router]);

  const fetchBusinesses = async () => {
    try {
      const businesses = await api.get<any[]>("/businesses");
      if (businesses.length > 0) {
        setBusinessId(businesses[0].id);
        fetchData(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchData = async (businessId: string) => {
    try {
      // Privacy settings are static for now, data requests come from API
      const mockSettings: PrivacySetting[] = [
        {
          id: "1",
          name: "Data Retention Policy",
          description: "Automatically delete conversations older than 90 days",
          enabled: true,
          category: "data_retention",
        },
        {
          id: "2",
          name: "Consent Management",
          description: "Require explicit consent before storing customer data",
          enabled: true,
          category: "consent",
        },
        {
          id: "3",
          name: "End-to-End Encryption",
          description: "Encrypt all messages in transit and at rest",
          enabled: true,
          category: "encryption",
        },
        {
          id: "4",
          name: "Role-Based Access Control",
          description: "Restrict data access based on user roles",
          enabled: true,
          category: "access_control",
        },
        {
          id: "5",
          name: "Data Minimization",
          description: "Collect only necessary customer information",
          enabled: false,
          category: "data_retention",
        },
        {
          id: "6",
          name: "Audit Logging",
          description: "Log all data access and modifications",
          enabled: true,
          category: "access_control",
        },
      ];

      const requestsData = await api.get<DataRequest[]>(`/businesses/${businessId}/data-requests`);
      setSettings(mockSettings);
      setDataRequests(requestsData);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async () => {
    if (!businessId || !newRequest.contactId || !newRequest.contactName) return;

    try {
      const request = await api.post<DataRequest>(`/businesses/${businessId}/data-requests`, {
        type: newRequest.type,
        contactId: newRequest.contactId,
        contactName: newRequest.contactName,
      });

      setDataRequests([request, ...dataRequests]);
      setNewRequest({ type: "export", contactId: "", contactName: "" });
      setIsCreating(false);
    } catch (error) {
      console.error("Failed to create data request:", error);
    }
  };

  const toggleSetting = (id: string) => {
    setSettings(settings.map(s =>
      s.id === id ? { ...s, enabled: !s.enabled } : s
    ));
  };

  const processRequest = async (id: string) => {
    if (!businessId) return;

    try {
      await api.post(`/businesses/${businessId}/data-requests/${id}/process`);
      setDataRequests(dataRequests.map(r =>
        r.id === id ? { ...r, status: "PROCESSING" as const } : r
      ));
    } catch (error) {
      console.error("Failed to process request:", error);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "data_retention": return "🗑️";
      case "consent": return "✅";
      case "encryption": return "🔒";
      case "access_control": return "🔐";
      default: return "⚙️";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "PROCESSING":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "COMPLETED":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "FAILED":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getRequestTypeLabel = (type: string) => {
    switch (type) {
      case "export": return "Data Export";
      case "delete": return "Data Deletion";
      case "rectify": return "Data Rectification";
      default: return type;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading privacy settings...
      </div>
    );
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
                Privacy & GDPR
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
            Privacy & GDPR Compliance
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Manage data privacy settings and handle customer data requests
          </p>
        </div>

        {/* Privacy Settings */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Privacy Settings
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {settings.map((setting) => (
              <div
                key={setting.id}
                className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-xl">{getCategoryIcon(setting.category)}</span>
                      <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                        {setting.name}
                      </h4>
                    </div>
                    <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                      {setting.description}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleSetting(setting.id)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      setting.enabled ? "bg-whatsapp-green" : "bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        setting.enabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Data Requests */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Data Subject Requests
            </h3>
            <Button onClick={() => setIsCreating(!isCreating)}>
              {isCreating ? "Cancel" : "New Request"}
            </Button>
          </div>

          {isCreating && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Request Type
                  </label>
                  <select
                    value={newRequest.type}
                    onChange={(e) => setNewRequest({ ...newRequest, type: e.target.value as any })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="export">Data Export</option>
                    <option value="delete">Data Deletion</option>
                    <option value="rectify">Data Rectification</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Contact ID
                  </label>
                  <Input
                    value={newRequest.contactId}
                    onChange={(e) => setNewRequest({ ...newRequest, contactId: e.target.value })}
                    placeholder="contact-123"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Contact Name
                  </label>
                  <Input
                    value={newRequest.contactName}
                    onChange={(e) => setNewRequest({ ...newRequest, contactName: e.target.value })}
                    placeholder="John Doe"
                  />
                </div>
              </div>
              <Button onClick={handleCreateRequest}>Create Request</Button>
            </div>
          )}

          <div className="mt-4 space-y-3">
            {dataRequests.map((request) => (
              <div
                key={request.id}
                className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-1">
                      <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                        {getRequestTypeLabel(request.type)}
                      </h4>
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(request.status)}`}>
                        {request.status}
                      </span>
                    </div>
                    <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                      {request.contactName} ({request.contactId})
                    </p>
                    <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                      Requested: {new Date(request.requestedAt).toLocaleString()}
                      {request.completedAt && ` • Completed: ${new Date(request.completedAt).toLocaleString()}`}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {request.status === "PENDING" && (
                      <Button
                        size="sm"
                        onClick={() => processRequest(request.id)}
                      >
                        Process
                      </Button>
                    )}
                    {request.status === "COMPLETED" && request.type === "export" && (
                      <Button size="sm" variant="outline">
                        Download
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* GDPR Information */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            GDPR Compliance Information
          </h3>
          <div className="space-y-3 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            <div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Data Subject Rights
              </h4>
              <p>
                Under GDPR, individuals have the right to access, rectify, erase, restrict processing,
                and port their personal data. Use the Data Subject Requests section above to handle these requests.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Data Retention
              </h4>
              <p>
                Configure data retention policies to automatically delete old conversations and customer data
                according to your business needs and legal requirements.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Consent Management
              </h4>
              <p>
                Ensure you have proper consent before collecting and processing customer data.
                Implement consent management tools to track and manage customer preferences.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Data Breach Response
              </h4>
              <p>
                In case of a data breach, you must notify the relevant supervisory authority within 72 hours
                and inform affected individuals if the breach is likely to result in high risk.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
