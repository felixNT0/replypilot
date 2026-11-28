"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface AnalyticsData {
  totalMessages: number;
  totalConversations: number;
  avgResponseTime: number;
  aiResponseRate: number;
  humanResponseRate: number;
  messagesByDay: { date: string; count: number }[];
  topContacts: { name: string; messageCount: number }[];
  sentimentBreakdown: { positive: number; neutral: number; negative: number };
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchBusinesses();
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
      // Simulate analytics data - in real implementation, this would come from API
      const mockData: AnalyticsData = {
        totalMessages: 1247,
        totalConversations: 89,
        avgResponseTime: 2.5,
        aiResponseRate: 68,
        humanResponseRate: 32,
        messagesByDay: [
          { date: "2024-01-01", count: 45 },
          { date: "2024-01-02", count: 52 },
          { date: "2024-01-03", count: 38 },
          { date: "2024-01-04", count: 61 },
          { date: "2024-01-05", count: 47 },
          { date: "2024-01-06", count: 33 },
          { date: "2024-01-07", count: 71 },
        ],
        topContacts: [
          { name: "John Doe", messageCount: 45 },
          { name: "Jane Smith", messageCount: 38 },
          { name: "Bob Johnson", messageCount: 32 },
          { name: "Alice Brown", messageCount: 28 },
          { name: "Charlie Wilson", messageCount: 24 },
        ],
        sentimentBreakdown: {
          positive: 65,
          neutral: 25,
          negative: 10,
        },
      };
      setAnalytics(mockData);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const exportData = () => {
    if (!analytics) return;
    
    const csvContent = `
Total Messages,${analytics.totalMessages}
Total Conversations,${analytics.totalConversations}
Avg Response Time,${analytics.avgResponseTime} hours
AI Response Rate,${analytics.aiResponseRate}%
Human Response Rate,${analytics.humanResponseRate}%
Positive Sentiment,${analytics.sentimentBreakdown.positive}%
Neutral Sentiment,${analytics.sentimentBreakdown.neutral}%
Negative Sentiment,${analytics.sentimentBreakdown.negative}%
    `;
    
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
                  {analytics.totalMessages.toLocaleString()}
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
                  {analytics.totalConversations}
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
                  {analytics.avgResponseTime}h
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
                  {analytics.aiResponseRate}%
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
              Message Volume (Last 7 Days)
            </h3>
            <div className="h-64 flex items-end justify-between space-x-2">
              {analytics.messagesByDay.map((day, index) => {
                const maxCount = Math.max(...analytics.messagesByDay.map(d => d.count));
                const height = (day.count / maxCount) * 100;
                return (
                  <div key={index} className="flex-1 flex flex-col items-center">
                    <div className="w-full bg-whatsapp-green rounded-t" style={{ height: `${height}%` }} />
                    <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-2">
                      {new Date(day.date).toLocaleDateString("en-US", { weekday: "short" })}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sentiment Analysis */}
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Customer Sentiment
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-whatsapp-gray dark:text-whatsapp-dark-text">Positive</span>
                  <span className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    {analytics.sentimentBreakdown.positive}%
                  </span>
                </div>
                <div className="w-full bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{ width: `${analytics.sentimentBreakdown.positive}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-whatsapp-gray dark:text-whatsapp-dark-text">Neutral</span>
                  <span className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    {analytics.sentimentBreakdown.neutral}%
                  </span>
                </div>
                <div className="w-full bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-full h-2">
                  <div
                    className="bg-yellow-500 h-2 rounded-full"
                    style={{ width: `${analytics.sentimentBreakdown.neutral}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-whatsapp-gray dark:text-whatsapp-dark-text">Negative</span>
                  <span className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    {analytics.sentimentBreakdown.negative}%
                  </span>
                </div>
                <div className="w-full bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-full h-2">
                  <div
                    className="bg-red-500 h-2 rounded-full"
                    style={{ width: `${analytics.sentimentBreakdown.negative}%` }}
                  />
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
          <div className="space-y-3">
            {analytics.topContacts.map((contact, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-whatsapp-green rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {contact.name.charAt(0)}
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
        </div>
      </div>
    </div>
  );
}
