"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Broadcast {
  id: string;
  name: string;
  message: string;
  audience: string;
  status: "DRAFT" | "SCHEDULED" | "SENDING" | "SENT" | "FAILED";
  scheduledAt?: string;
  sentAt?: string;
  totalRecipients: number;
  deliveredCount: number;
  failedCount: number;
  createdAt: string;
}

export default function BroadcastPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newBroadcast, setNewBroadcast] = useState({
    name: "",
    message: "",
    audience: "all",
    scheduledAt: "",
  });

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchBroadcasts();
  }, [user, router]);

  const fetchBroadcasts = async () => {
    try {
      // Mock data
      const mockBroadcasts: Broadcast[] = [
        {
          id: "1",
          name: "Holiday Sale Announcement",
          message: "🎉 Big Holiday Sale! Get 50% off all products this weekend only! Use code HOLIDAY50",
          audience: "all",
          status: "SENT",
          sentAt: "2024-01-15T10:00:00Z",
          totalRecipients: 245,
          deliveredCount: 238,
          failedCount: 7,
          createdAt: "2024-01-14T15:30:00Z",
        },
        {
          id: "2",
          name: "New Product Launch",
          message: "🚀 Exciting news! Our new product is here. Check it out and let us know what you think!",
          audience: "vip",
          status: "SCHEDULED",
          scheduledAt: "2024-01-20T09:00:00Z",
          totalRecipients: 89,
          deliveredCount: 0,
          failedCount: 0,
          createdAt: "2024-01-15T11:00:00Z",
        },
        {
          id: "3",
          name: "Weekly Newsletter",
          message: "📧 Your weekly update: New arrivals, special offers, and company news.",
          audience: "subscribers",
          status: "DRAFT",
          totalRecipients: 156,
          deliveredCount: 0,
          failedCount: 0,
          createdAt: "2024-01-15T14:00:00Z",
        },
      ];

      setBroadcasts(mockBroadcasts);
    } catch (error) {
      console.error("Failed to fetch broadcasts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBroadcast = () => {
    if (!newBroadcast.name || !newBroadcast.message) return;

    const broadcast: Broadcast = {
      id: Date.now().toString(),
      name: newBroadcast.name,
      message: newBroadcast.message,
      audience: newBroadcast.audience,
      status: newBroadcast.scheduledAt ? "SCHEDULED" : "DRAFT",
      scheduledAt: newBroadcast.scheduledAt || undefined,
      totalRecipients: 0,
      deliveredCount: 0,
      failedCount: 0,
      createdAt: new Date().toISOString(),
    };

    setBroadcasts([broadcast, ...broadcasts]);
    setNewBroadcast({ name: "", message: "", audience: "all", scheduledAt: "" });
    setIsCreating(false);
  };

  const sendBroadcast = (id: string) => {
    setBroadcasts(broadcasts.map(b => 
      b.id === id ? { ...b, status: "SENDING" as const } : b
    ));

    // Simulate sending
    setTimeout(() => {
      setBroadcasts(broadcasts.map(b => 
        b.id === id ? { 
          ...b, 
          status: "SENT" as const,
          sentAt: new Date().toISOString(),
          deliveredCount: b.totalRecipients - Math.floor(b.totalRecipients * 0.05),
          failedCount: Math.floor(b.totalRecipients * 0.05),
        } : b
      ));
    }, 2000);
  };

  const deleteBroadcast = (id: string) => {
    setBroadcasts(broadcasts.filter(b => b.id !== id));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "DRAFT":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
      case "SCHEDULED":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "SENDING":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "SENT":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "FAILED":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getAudienceLabel = (audience: string) => {
    switch (audience) {
      case "all": return "All Contacts";
      case "vip": return "VIP Customers";
      case "subscribers": return "Newsletter Subscribers";
      case "inactive": return "Inactive Customers";
      default: return audience;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading broadcasts...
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
                Broadcast Messages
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
            Broadcast Messages
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Send messages to multiple contacts at once
          </p>
        </div>

        {/* Create Broadcast */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Create New Broadcast
            </h3>
            <Button onClick={() => setIsCreating(!isCreating)}>
              {isCreating ? "Cancel" : "Create Broadcast"}
            </Button>
          </div>

          {isCreating && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Broadcast Name
                  </label>
                  <Input
                    value={newBroadcast.name}
                    onChange={(e) => setNewBroadcast({ ...newBroadcast, name: e.target.value })}
                    placeholder="e.g., Holiday Sale Announcement"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Audience
                  </label>
                  <select
                    value={newBroadcast.audience}
                    onChange={(e) => setNewBroadcast({ ...newBroadcast, audience: e.target.value })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="all">All Contacts</option>
                    <option value="vip">VIP Customers</option>
                    <option value="subscribers">Newsletter Subscribers</option>
                    <option value="inactive">Inactive Customers</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Message Content
                </label>
                <textarea
                  value={newBroadcast.message}
                  onChange={(e) => setNewBroadcast({ ...newBroadcast, message: e.target.value })}
                  className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  rows={4}
                  placeholder="Enter your broadcast message..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Schedule (optional)
                </label>
                <Input
                  type="datetime-local"
                  value={newBroadcast.scheduledAt}
                  onChange={(e) => setNewBroadcast({ ...newBroadcast, scheduledAt: e.target.value })}
                />
                <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                  Leave empty to send immediately
                </p>
              </div>
              <Button onClick={handleCreateBroadcast}>Create Broadcast</Button>
            </div>
          )}
        </div>

        {/* Broadcasts List */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          {broadcasts.length === 0 ? (
            <div className="p-8 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              No broadcasts yet. Create your first broadcast to get started.
            </div>
          ) : (
            <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
              {broadcasts.map((broadcast) => (
                <div key={broadcast.id} className="p-6 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                          {broadcast.name}
                        </h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(broadcast.status)}`}>
                          {broadcast.status}
                        </span>
                      </div>
                      <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-3 line-clamp-2">
                        {broadcast.message}
                      </p>
                      <div className="flex items-center space-x-4 text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        <span>Audience: {getAudienceLabel(broadcast.audience)}</span>
                        <span>Recipients: {broadcast.totalRecipients}</span>
                        {broadcast.status === "SENT" && (
                          <>
                            <span className="text-green-600 dark:text-green-400">
                              Delivered: {broadcast.deliveredCount}
                            </span>
                            <span className="text-red-600 dark:text-red-400">
                              Failed: {broadcast.failedCount}
                            </span>
                          </>
                        )}
                      </div>
                      {broadcast.scheduledAt && (
                        <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                          Scheduled: {new Date(broadcast.scheduledAt).toLocaleString()}
                        </p>
                      )}
                      {broadcast.sentAt && (
                        <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                          Sent: {new Date(broadcast.sentAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      {broadcast.status === "DRAFT" && (
                        <Button
                          size="sm"
                          onClick={() => sendBroadcast(broadcast.id)}
                        >
                          Send Now
                        </Button>
                      )}
                      {broadcast.status === "SCHEDULED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => sendBroadcast(broadcast.id)}
                        >
                          Send Now
                        </Button>
                      )}
                      <button
                        onClick={() => deleteBroadcast(broadcast.id)}
                        className="px-3 py-1 text-xs bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 rounded hover:bg-red-200 dark:hover:bg-red-900/30"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
