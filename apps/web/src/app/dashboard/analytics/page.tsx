"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface AnalyticsOverview {
  totals: {
    contacts: number;
    conversations: number;
    messages: number;
    messagesLast30Days: number;
    newConversationsLast7Days: number;
  };
  conversations: {
    open: number;
    needsAttention: number;
    resolved: number;
    aiMode: number;
    humanMode: number;
    aiResponseRate: number;
  };
  messages: {
    incoming: number;
    outgoing: number;
    byDay: { date: string; count: number }[];
  };
  avgResponseTimeMinutes: number | null;
  topContacts: { name: string; messageCount: number }[];
}

function formatResponseTime(minutes: number | null): string {
  if (minutes === null) return "—";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = minutes / 60;
  if (hours < 24) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
        fetchAnalytics(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchAnalytics = async (bid: string) => {
    try {
      const data = await api.get<AnalyticsOverview>(
        `/businesses/${bid}/analytics/overview`,
      );
      setAnalytics(data);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const exportData = () => {
    if (!analytics) return;

    const csvContent = [
      "Metric,Value",
      `Total Contacts,${analytics.totals.contacts}`,
      `Total Conversations,${analytics.totals.conversations}`,
      `Total Messages,${analytics.totals.messages}`,
      `Messages (Last 30 Days),${analytics.totals.messagesLast30Days}`,
      `New Conversations (Last 7 Days),${analytics.totals.newConversationsLast7Days}`,
      `Open Conversations,${analytics.conversations.open}`,
      `Needs Attention,${analytics.conversations.needsAttention}`,
      `Resolved Conversations,${analytics.conversations.resolved}`,
      `AI Mode Conversations,${analytics.conversations.aiMode}`,
      `Human Mode Conversations,${analytics.conversations.humanMode}`,
      `AI Response Rate,${analytics.conversations.aiResponseRate}%`,
      `Incoming Messages,${analytics.messages.incoming}`,
      `Outgoing Messages,${analytics.messages.outgoing}`,
      `Avg Response Time (min),${analytics.avgResponseTimeMinutes ?? "N/A"}`,
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading analytics...
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        <div className="text-center">
          <p className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-4">
            No analytics data available
          </p>
          <Button onClick={() => router.push("/dashboard")}>Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  const byDay = analytics.messages.byDay.slice(-14);
  const maxCount = Math.max(...byDay.map((d) => d.count), 1);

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
                Analytics
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" onClick={exportData}>
                Export Data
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
            Analytics Dashboard
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Monitor your WhatsApp communication performance
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  Total Messages
                </p>
                <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
                  {analytics.totals.messages.toLocaleString()}
                </p>
                <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                  +{analytics.totals.messagesLast30Days} in last 30 days
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  Total Conversations
                </p>
                <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
                  {analytics.totals.conversations}
                </p>
                <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                  {analytics.totals.newConversationsLast7Days} new this week
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  Avg Response Time
                </p>
                <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
                  {formatResponseTime(analytics.avgResponseTimeMinutes)}
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  AI Response Rate
                </p>
                <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
                  {analytics.conversations.aiResponseRate}%
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Message Volume Chart */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Message Volume (Last 14 Days)
            </h3>
            {byDay.length === 0 ? (
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text text-center py-12">
                No messages yet
              </p>
            ) : (
              <div className="h-64 flex items-end justify-between space-x-2">
                {byDay.map((day) => {
                  const height = (day.count / maxCount) * 100;
                  return (
                    <div key={day.date} className="flex-1 flex flex-col items-center">
                      <div
                        className="w-full bg-whatsapp-green rounded-t"
                        style={{ height: `${Math.max(height, 2)}%` }}
                        title={`${day.count} messages`}
                      />
                      <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-2">
                        {new Date(day.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Conversation Status */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Conversation Status
            </h3>
            <div className="space-y-4">
              {[
                { label: "Open", value: analytics.conversations.open, color: "bg-green-500" },
                { label: "Needs Attention", value: analytics.conversations.needsAttention, color: "bg-yellow-500" },
                { label: "Resolved", value: analytics.conversations.resolved, color: "bg-blue-500" },
              ].map((item) => {
                const total = Math.max(analytics.totals.conversations, 1);
                const pct = Math.round((item.value / total) * 100);
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-whatsapp-gray dark:text-whatsapp-dark-text">{item.label}</span>
                      <span className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        {item.value} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-full h-2">
                      <div
                        className={`${item.color} h-2 rounded-full`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="pt-2 border-t border-whatsapp-border dark:border-whatsapp-dark-border">
                <div className="flex justify-between text-sm">
                  <span className="text-whatsapp-gray dark:text-whatsapp-dark-text">Contacts</span>
                  <span className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    {analytics.totals.contacts}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Top Contacts */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Top Active Contacts
          </h3>
          {analytics.topContacts.length === 0 ? (
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text text-center py-8">
              No contact activity yet
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.topContacts.map((contact, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-whatsapp-green rounded-full flex items-center justify-center text-white text-sm font-medium">
                      {contact.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-whatsapp-gray dark:text-whatsapp-dark-text font-medium">
                      {contact.name}
                    </span>
                  </div>
                  <span className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    {contact.messageCount} messages
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
