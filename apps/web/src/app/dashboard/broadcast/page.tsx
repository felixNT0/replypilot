"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/page-loader";
import { getBusinesses } from "@/lib/business";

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
  const { toast } = useToast();
  const router = useRouter();
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Broadcast | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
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
    fetchBusinesses();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router]);

  const fetchBusinesses = async () => {
    try {
      const businesses = await getBusinesses();
      if (businesses.length > 0) {
        setBusinessId(businesses[0].id);
        fetchBroadcasts(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchBroadcasts = async (businessId: string) => {
    try {
      const data = await api.get<Broadcast[]>(`/businesses/${businessId}/broadcasts`);
      setBroadcasts(data);
    } catch (error) {
      console.error("Failed to fetch broadcasts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBroadcast = async () => {
    if (!businessId || !newBroadcast.name || !newBroadcast.message) return;

    try {
      const broadcast = await api.post<Broadcast>(`/businesses/${businessId}/broadcasts`, {
        name: newBroadcast.name,
        message: newBroadcast.message,
        audience: newBroadcast.audience,
        scheduledAt: newBroadcast.scheduledAt || undefined,
      });

      setBroadcasts([broadcast, ...broadcasts]);
      setNewBroadcast({ name: "", message: "", audience: "all", scheduledAt: "" });
      setIsCreating(false);
      toast.success("Broadcast created");
    } catch (error) {
      console.error("Failed to create broadcast:", error);
      toast.error("Failed to create broadcast");
    }
  };

  const sendBroadcast = async (id: string) => {
    if (!businessId) return;

    try {
      await api.post(`/businesses/${businessId}/broadcasts/${id}/send`);
      setBroadcasts(broadcasts.map(b =>
        b.id === id ? { ...b, status: "SENDING" as const } : b
      ));
      toast.success("Broadcast is being sent");
    } catch (error) {
      console.error("Failed to send broadcast:", error);
      toast.error("Failed to send broadcast");
    }
  };

  const confirmDeleteBroadcast = async () => {
    if (!businessId || !deleteTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/broadcasts/${deleteTarget.id}`);
      setBroadcasts(broadcasts.filter(b => b.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Broadcast deleted");
    } catch (error) {
      console.error("Failed to delete broadcast:", error);
      toast.error("Failed to delete broadcast");
    } finally {
      setDeleting(false);
    }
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
      <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-8 w-48 mb-6" /><div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border p-4 space-y-3"><div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-24" /></div><div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-24" /></div><div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-24" /></div><div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-24" /></div><div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-24" /></div><div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-24" /></div><div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-24" /></div><div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 w-24" /></div></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
      <nav className="bg-whatsapp-white dark:bg-whatsapp-dark-card shadow-sm border-b border-whatsapp-border dark:border-whatsapp-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-whatsapp-green-dark dark:text-whatsapp-green">
                Broadcast Messages
              </h1>
            </div>
            <div className="flex items-center space-x-4">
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
                        onClick={() => setDeleteTarget(broadcast)}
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

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Broadcast"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteBroadcast}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
