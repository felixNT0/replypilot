"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface ApiConversation {
  id: string;
  status: "OPEN" | "NEEDS_ATTENTION" | "RESOLVED";
  updatedAt: string;
  contact: {
    name?: string;
    whatsappNumber: string;
  };
  messages: { content: string; createdAt: string }[];
  _count?: { messages: number };
}

interface Conversation {
  id: string;
  contact: {
    name?: string;
    whatsappNumber: string;
  };
  lastMessage?: string;
  lastMessageAt: string;
  status: "OPEN" | "NEEDS_ATTENTION" | "RESOLVED";
  messageCount: number;
}

export default function HistoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [dateRange, setDateRange] = useState({
    start: "",
    end: "",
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
        fetchConversations(businesses[0].id);
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchConversations = async (bid: string) => {
    try {
      const data = await api.get<ApiConversation[]>(
        `/businesses/${bid}/conversations`,
      );

      const mapped: Conversation[] = data.map((conv) => ({
        id: conv.id,
        contact: conv.contact,
        lastMessage: conv.messages?.[0]?.content,
        lastMessageAt:
          conv.messages?.[0]?.createdAt || conv.updatedAt,
        status: conv.status,
        messageCount: conv._count?.messages ?? conv.messages?.length ?? 0,
      }));

      setConversations(mapped);
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredConversations = conversations.filter(conv => {
    const matchesSearch =
      conv.contact.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.contact.whatsappNumber.includes(searchQuery) ||
      conv.lastMessage?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = filterStatus === "all" || conv.status === filterStatus;

    const convDate = new Date(conv.lastMessageAt);
    const matchesDateRange =
      (!dateRange.start || convDate >= new Date(dateRange.start)) &&
      (!dateRange.end || convDate <= new Date(dateRange.end));

    return matchesSearch && matchesStatus && matchesDateRange;
  });

  const exportConversations = () => {
    const csvContent = [
      ["Contact Name", "Phone Number", "Last Message", "Status", "Message Count", "Last Activity"],
      ...filteredConversations.map(conv => [
        conv.contact.name || "Unknown",
        conv.contact.whatsappNumber,
        conv.lastMessage || "",
        conv.status,
        conv.messageCount.toString(),
        new Date(conv.lastMessageAt).toLocaleString(),
      ]),
    ].map(row => row.map(cell => `"${cell}"`).join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversations-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Conversations exported");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "OPEN":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "NEEDS_ATTENTION":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "RESOLVED":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading conversations...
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
                Conversation History
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" onClick={exportConversations}>
                Export CSV
              </Button>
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
            Conversation History
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Search and export your conversation history
          </p>
        </div>

        {/* Filters */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Search
              </label>
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, phone, or message..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
              >
                <option value="all">All Status</option>
                <option value="OPEN">Open</option>
                <option value="NEEDS_ATTENTION">Needs Attention</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Start Date
              </label>
              <Input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                End Date
              </label>
              <Input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              No conversations found matching your criteria.
            </div>
          ) : (
            <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
              {filteredConversations.map((conv) => (
                <div
                  key={conv.id}
                  className="p-4 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors cursor-pointer"
                  onClick={() => router.push(`/dashboard/inbox?conversation=${conv.id}`)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-whatsapp-green rounded-full flex items-center justify-center text-white font-medium">
                        {(conv.contact.name || conv.contact.whatsappNumber).charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                          {conv.contact.name || conv.contact.whatsappNumber}
                        </h3>
                        <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                          {conv.contact.whatsappNumber}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text line-clamp-1 max-w-xs">
                          {conv.lastMessage}
                        </p>
                        <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                          {new Date(conv.lastMessageAt).toLocaleString()}
                        </p>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(conv.status)}`}>
                        {conv.status.replace("_", " ")}
                      </span>
                      <span className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        {conv.messageCount} msgs
                      </span>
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
