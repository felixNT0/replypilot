"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Insight {
  id: string;
  type: "recommendation" | "trend" | "alert" | "opportunity";
  title: string;
  description: string;
  impact: "high" | "medium" | "low";
  category: "customer_service" | "sales" | "operations" | "ai_performance";
  createdAt: string;
  actionUrl?: string;
}

export default function InsightsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>("all");

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchInsights();
  }, [user, router]);

  const fetchInsights = async () => {
    try {
      // Mock data - in real implementation, this would come from AI analysis
      const mockInsights: Insight[] = [
        {
          id: "1",
          type: "recommendation",
          title: "Increase AI Response Rate",
          description: "Your AI is handling 68% of conversations. Consider expanding AI capabilities to handle more complex queries and reduce human workload.",
          impact: "high",
          category: "ai_performance",
          createdAt: "2024-01-15T10:00:00Z",
          actionUrl: "/dashboard/settings",
        },
        {
          id: "2",
          type: "trend",
          title: "Peak Conversation Times",
          description: "Conversations spike between 2-4 PM on weekdays. Consider scheduling more staff during these hours or enabling AI auto-responses.",
          impact: "medium",
          category: "operations",
          createdAt: "2024-01-15T09:00:00Z",
        },
        {
          id: "3",
          type: "alert",
          title: "Negative Sentiment Spike",
          description: "Negative sentiment increased by 15% this week. Review recent conversations for potential issues or service gaps.",
          impact: "high",
          category: "customer_service",
          createdAt: "2024-01-14T16:00:00Z",
          actionUrl: "/dashboard/sentiment",
        },
        {
          id: "4",
          type: "opportunity",
          title: "Upsell Opportunity Detected",
          description: "Customers asking about premium features increased by 23%. Consider creating targeted campaigns for these prospects.",
          impact: "medium",
          category: "sales",
          createdAt: "2024-01-14T14:00:00Z",
          actionUrl: "/dashboard/broadcast",
        },
        {
          id: "5",
          type: "recommendation",
          title: "Improve Response Time",
          description: "Average response time is 2.5 hours. Implementing quick replies and auto-responders could reduce this to under 30 minutes.",
          impact: "high",
          category: "customer_service",
          createdAt: "2024-01-14T12:00:00Z",
          actionUrl: "/dashboard/auto-replies",
        },
        {
          id: "6",
          type: "trend",
          title: "Contact Growth Rate",
          description: "New contacts increased by 18% this month. Your segmentation strategy is working well - consider creating more targeted groups.",
          impact: "low",
          category: "operations",
          createdAt: "2024-01-13T10:00:00Z",
          actionUrl: "/dashboard/segmentation",
        },
      ];

      setInsights(mockInsights);
    } catch (error) {
      console.error("Failed to fetch insights:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredInsights = insights.filter(insight => 
    filterType === "all" || insight.type === filterType
  );

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "recommendation": return "💡";
      case "trend": return "📈";
      case "alert": return "⚠️";
      case "opportunity": return "🎯";
      default: return "📋";
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "recommendation":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "trend":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "alert":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      case "opportunity":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "customer_service": return "Customer Service";
      case "sales": return "Sales";
      case "operations": return "Operations";
      case "ai_performance": return "AI Performance";
      default: return category;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Analyzing insights...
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
                AI Insights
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
            AI Insights & Recommendations
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            AI-powered insights to improve your business performance
          </p>
        </div>

        {/* Filter */}
        <div className="mb-6">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg bg-whatsapp-white dark:bg-whatsapp-dark-input text-whatsapp-gray dark:text-whatsapp-dark-text"
          >
            <option value="all">All Insights</option>
            <option value="recommendation">Recommendations</option>
            <option value="trend">Trends</option>
            <option value="alert">Alerts</option>
            <option value="opportunity">Opportunities</option>
          </select>
        </div>

        {/* Insights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredInsights.map((insight) => (
            <div
              key={insight.id}
              className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{getTypeIcon(insight.type)}</span>
                  <div>
                    <h3 className="font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                      {insight.title}
                    </h3>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className={`px-2 py-1 text-xs rounded-full ${getTypeColor(insight.type)}`}>
                        {insight.type}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded-full ${getImpactColor(insight.impact)}`}>
                        {insight.impact} impact
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-4">
                {insight.description}
              </p>
              <div className="flex items-center justify-between">
                <div className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  <span>{getCategoryLabel(insight.category)}</span>
                  <span className="ml-2">•</span>
                  <span className="ml-2">{new Date(insight.createdAt).toLocaleDateString()}</span>
                </div>
                {insight.actionUrl && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => router.push(insight.actionUrl!)}
                  >
                    Take Action
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {filteredInsights.length === 0 && (
          <div className="text-center py-12 text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            <div className="text-6xl mb-4">💡</div>
            <p>No insights available for this filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
