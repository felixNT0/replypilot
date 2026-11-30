"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface SentimentData {
  id: string;
  contactName: string;
  message: string;
  sentiment: "positive" | "neutral" | "negative";
  confidence: number;
  timestamp: string;
  conversationId: string;
}

export default function SentimentPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [sentiments, setSentiments] = useState<SentimentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSentiment, setFilterSentiment] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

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
        fetchSentiments(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchSentiments = async (businessId: string) => {
    try {
      // Placeholder conversations until real message history is surfaced;
      // sentiment/confidence are replaced by live AI analysis below.
      const mockSentiments: SentimentData[] = [
        {
          id: "1",
          contactName: "John Doe",
          message: "This is amazing! I love the new features you added. Thank you so much!",
          sentiment: "positive",
          confidence: 0.95,
          timestamp: "2024-01-15T10:30:00Z",
          conversationId: "conv-1",
        },
        {
          id: "2",
          contactName: "Jane Smith",
          message: "I'm not sure about this. Can you explain more?",
          sentiment: "neutral",
          confidence: 0.78,
          timestamp: "2024-01-15T09:15:00Z",
          conversationId: "conv-2",
        },
        {
          id: "3",
          contactName: "Bob Johnson",
          message: "This is terrible! I've been waiting for hours and nothing has changed.",
          sentiment: "negative",
          confidence: 0.92,
          timestamp: "2024-01-15T08:45:00Z",
          conversationId: "conv-3",
        },
      ];

      const enriched = await Promise.all(
        mockSentiments.map(async (s) => {
          const result = await analyzeMessage(businessId, s.message);
          if (!result) return s;
          return {
            ...s,
            sentiment: result.sentiment as SentimentData["sentiment"],
            confidence: result.confidence,
          };
        }),
      );

      setSentiments(enriched);
    } catch (error) {
      console.error("Failed to fetch sentiments:", error);
    } finally {
      setLoading(false);
    }
  };

  const analyzeMessage = async (bid: string, message: string) => {
    try {
      return await api.post<{ sentiment: string; confidence: number }>("/ai/sentiment", {
        businessId: bid,
        message,
      });
    } catch (error) {
      console.error("Failed to analyze sentiment:", error);
      return null;
    }
  };

  const filteredSentiments = sentiments.filter(s => {
    const matchesSentiment = filterSentiment === "all" || s.sentiment === filterSentiment;
    const matchesSearch =
      s.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.message.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSentiment && matchesSearch;
  });

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case "positive":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "neutral":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "negative":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case "positive": return "😊";
      case "neutral": return "😐";
      case "negative": return "😞";
      default: return "❓";
    }
  };

  const stats = {
    total: sentiments.length,
    positive: sentiments.filter(s => s.sentiment === "positive").length,
    neutral: sentiments.filter(s => s.sentiment === "neutral").length,
    negative: sentiments.filter(s => s.sentiment === "negative").length,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Analyzing sentiments...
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
                Sentiment Analysis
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
            Sentiment Analysis
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            AI-powered analysis of customer message sentiment
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Total Analyzed</p>
            <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">{stats.total}</p>
          </div>
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Positive</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.positive}</p>
          </div>
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Neutral</p>
            <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.neutral}</p>
          </div>
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Negative</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.negative}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search messages or contacts..."
              />
            </div>
            <select
              value={filterSentiment}
              onChange={(e) => setFilterSentiment(e.target.value)}
              className="px-4 py-2 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg bg-whatsapp-white dark:bg-whatsapp-dark-input text-whatsapp-gray dark:text-whatsapp-dark-text"
            >
              <option value="all">All Sentiments</option>
              <option value="positive">Positive</option>
              <option value="neutral">Neutral</option>
              <option value="negative">Negative</option>
            </select>
          </div>
        </div>

        {/* Sentiment List */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          {filteredSentiments.length === 0 ? (
            <div className="p-8 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              No sentiment data found.
            </div>
          ) : (
            <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
              {filteredSentiments.map((sentiment) => (
                <div key={sentiment.id} className="p-4 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-2xl">{getSentimentIcon(sentiment.sentiment)}</span>
                        <div>
                          <h3 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                            {sentiment.contactName}
                          </h3>
                          <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                            {new Date(sentiment.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-2">
                        "{sentiment.message}"
                      </p>
                      <div className="flex items-center space-x-3">
                        <span className={`px-2 py-1 text-xs rounded-full ${getSentimentColor(sentiment.sentiment)}`}>
                          {sentiment.sentiment}
                        </span>
                        <span className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                          Confidence: {(sentiment.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/dashboard/inbox?conversation=${sentiment.conversationId}`)}
                    >
                      View Conversation
                    </Button>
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
