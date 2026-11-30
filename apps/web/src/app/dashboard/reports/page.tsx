"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface ApiConversation {
  id: string;
  status: string;
  mode: string;
  updatedAt: string;
  contact: {
    name?: string;
    whatsappNumber: string;
  };
  messages: { content: string; createdAt: string; direction: string }[];
  _count?: { messages: number };
}

interface ReportRow {
  contact: string;
  phone: string;
  status: string;
  mode: string;
  messageCount: number;
  lastMessage: string;
  lastActivity: string;
}

const availableMetrics = [
  { id: "contact", label: "Contact" },
  { id: "phone", label: "Phone" },
  { id: "status", label: "Status" },
  { id: "mode", label: "Mode (AI/Human)" },
  { id: "messageCount", label: "Message Count" },
  { id: "lastMessage", label: "Last Message" },
  { id: "lastActivity", label: "Last Activity" },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reportName, setReportName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [metrics, setMetrics] = useState<string[]>(
    availableMetrics.map((m) => m.id),
  );
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    api
      .get<any[]>("/businesses")
      .then((businesses) => {
        if (businesses.length > 0) setBusinessId(businesses[0].id);
      })
      .catch((err) => console.error("Failed to fetch businesses:", err))
      .finally(() => setLoading(false));
  }, [user, router]);

  const toggleMetric = (id: string) => {
    setMetrics((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id],
    );
  };

  const generateReport = async () => {
    if (!businessId) return;
    setGenerating(true);
    setError("");
    setRows(null);

    try {
      const conversations = await api.get<ApiConversation[]>(
        `/businesses/${businessId}/conversations`,
      );

      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate + "T23:59:59") : null;

      const filtered = conversations
        .map((conv) => {
          const lastActivity = conv.messages?.[0]?.createdAt || conv.updatedAt;
          return {
            contact: conv.contact.name || conv.contact.whatsappNumber,
            phone: conv.contact.whatsappNumber,
            status: conv.status,
            mode: conv.mode,
            messageCount: conv._count?.messages ?? 0,
            lastMessage: conv.messages?.[0]?.content || "",
            lastActivity,
            _date: new Date(lastActivity),
          };
        })
        .filter((c) => {
          if (start && c._date < start) return false;
          if (end && c._date > end) return false;
          return true;
        })
        .sort((a, b) => b._date.getTime() - a._date.getTime());

      setRows(
        filtered.map((c) => {
          const { _date, ...rest } = c;
          void _date;
          return rest;
        }),
      );
    } catch (err) {
      console.error("Failed to generate report:", err);
      setError("Failed to generate report. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const exportReport = () => {
    if (!rows) return;

    const headers = availableMetrics
      .filter((m) => metrics.includes(m.id))
      .map((m) => m.label);

    const csvContent = [
      `Report,${reportName || "Conversation Report"}`,
      `Generated,${new Date().toISOString()}`,
      `Date Range,${startDate || "All"} to ${endDate || "All"}`,
      "",
      headers.join(","),
      ...rows.map((row) =>
        metrics
          .map((m) => {
            const value =
              m === "lastActivity"
                ? new Date(row.lastActivity).toLocaleString()
                : String(row[m as keyof ReportRow] ?? "");
            return `"${value.replace(/"/g, '""')}"`;
          })
          .join(","),
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(reportName || "conversation-report").replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading reports...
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
                Reports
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
            Reports
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Generate conversation reports and export them as CSV
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Generate Report
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Report Name
              </label>
              <Input
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                placeholder="e.g., January Support Report"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Start Date
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                End Date
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
              Columns to Include
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {availableMetrics.map((metric) => (
                <label key={metric.id} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={metrics.includes(metric.id)}
                    onChange={() => toggleMetric(metric.id)}
                    className="w-4 h-4 text-whatsapp-green border-whatsapp-border rounded focus:ring-whatsapp-green"
                  />
                  <span className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-text">
                    {metric.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={generateReport} disabled={generating}>
              {generating ? "Generating..." : "Generate Report"}
            </Button>
          </div>
        </div>

        {rows && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
            <div className="p-4 border-b border-whatsapp-border dark:border-whatsapp-dark-border flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                  {reportName || "Conversation Report"}
                </h3>
                <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  {rows.length} conversation{rows.length === 1 ? "" : "s"} found
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={exportReport}>
                Export CSV
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary">
                  <tr>
                    {availableMetrics
                      .filter((m) => metrics.includes(m.id))
                      .map((m) => (
                        <th
                          key={m.id}
                          className="px-4 py-3 text-left font-medium text-whatsapp-gray dark:text-whatsapp-dark-text"
                        >
                          {m.label}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
                  {rows.slice(0, 100).map((row, i) => (
                    <tr key={i} className="hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover">
                      {metrics.map((m) => (
                        <td
                          key={m}
                          className="px-4 py-3 text-whatsapp-gray dark:text-whatsapp-dark-text max-w-xs truncate"
                        >
                          {m === "lastActivity"
                            ? new Date(row.lastActivity).toLocaleString()
                            : row[m as keyof ReportRow]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 100 && (
              <p className="p-4 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text text-center">
                Showing first 100 of {rows.length} rows. Export CSV for full data.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
