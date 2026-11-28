"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Report {
  id: string;
  name: string;
  type: "daily" | "weekly" | "monthly" | "custom";
  dateRange: { start: string; end: string };
  metrics: string[];
  lastGenerated?: string;
  scheduledFor?: string;
  createdAt: string;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newReport, setNewReport] = useState({
    name: "",
    type: "weekly" as "daily" | "weekly" | "monthly" | "custom",
    startDate: "",
    endDate: "",
    metrics: ["messages", "conversations", "response_time", "ai_rate"],
    scheduleEmail: "",
  });

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchReports();
  }, [user, router]);

  const fetchReports = async () => {
    try {
      // Mock data
      const mockReports: Report[] = [
        {
          id: "1",
          name: "Weekly Performance Report",
          type: "weekly",
          dateRange: { start: "2024-01-08", end: "2024-01-14" },
          metrics: ["messages", "conversations", "response_time", "ai_rate"],
          lastGenerated: "2024-01-15T08:00:00Z",
          scheduledFor: "Every Monday at 9AM",
          createdAt: "2024-01-01T10:00:00Z",
        },
        {
          id: "2",
          name: "Monthly Analytics Summary",
          type: "monthly",
          dateRange: { start: "2024-01-01", end: "2024-01-31" },
          metrics: ["messages", "conversations", "sentiment", "top_contacts"],
          lastGenerated: "2024-01-01T08:00:00Z",
          scheduledFor: "1st of every month at 8AM",
          createdAt: "2024-01-01T09:00:00Z",
        },
        {
          id: "3",
          name: "Custom Q4 Report",
          type: "custom",
          dateRange: { start: "2023-10-01", end: "2023-12-31" },
          metrics: ["messages", "conversations", "revenue", "satisfaction"],
          lastGenerated: "2024-01-10T14:30:00Z",
          createdAt: "2024-01-05T11:00:00Z",
        },
      ];

      setReports(mockReports);
    } catch (error) {
      console.error("Failed to fetch reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReport = () => {
    if (!newReport.name) return;

    const report: Report = {
      id: Date.now().toString(),
      name: newReport.name,
      type: newReport.type,
      dateRange: { start: newReport.startDate, end: newReport.endDate },
      metrics: newReport.metrics,
      scheduledFor: newReport.scheduleEmail ? "Custom schedule" : undefined,
      createdAt: new Date().toISOString(),
    };

    setReports([report, ...reports]);
    setNewReport({
      name: "",
      type: "weekly",
      startDate: "",
      endDate: "",
      metrics: ["messages", "conversations", "response_time", "ai_rate"],
      scheduleEmail: "",
    });
    setIsCreating(false);
  };

  const generateReport = (id: string) => {
    setReports(reports.map(r => 
      r.id === id ? { ...r, lastGenerated: new Date().toISOString() } : r
    ));
  };

  const deleteReport = (id: string) => {
    setReports(reports.filter(r => r.id !== id));
  };

  const exportReport = (id: string) => {
    const report = reports.find(r => r.id === id);
    if (!report) return;

    const csvContent = `
Report Name,${report.name}
Type,${report.type}
Date Range,${report.dateRange.start} to ${report.dateRange.end}
Metrics,${report.metrics.join(", ")}
Last Generated,${report.lastGenerated || "Never"}
    `;

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.name.replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleMetric = (metric: string) => {
    setNewReport({
      ...newReport,
      metrics: newReport.metrics.includes(metric)
        ? newReport.metrics.filter(m => m !== metric)
        : [...newReport.metrics, metric],
    });
  };

  const availableMetrics = [
    { id: "messages", label: "Message Volume" },
    { id: "conversations", label: "Conversations" },
    { id: "response_time", label: "Response Time" },
    { id: "ai_rate", label: "AI Response Rate" },
    { id: "sentiment", label: "Sentiment Analysis" },
    { id: "top_contacts", label: "Top Contacts" },
    { id: "revenue", label: "Revenue" },
    { id: "satisfaction", label: "Satisfaction Score" },
  ];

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
                Reports & Analytics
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
            Reports & Analytics
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Generate and schedule custom reports for your business
          </p>
        </div>

        {/* Create Report */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Create New Report
            </h3>
            <Button onClick={() => setIsCreating(!isCreating)}>
              {isCreating ? "Cancel" : "Create Report"}
            </Button>
          </div>

          {isCreating && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Report Name
                  </label>
                  <Input
                    value={newReport.name}
                    onChange={(e) => setNewReport({ ...newReport, name: e.target.value })}
                    placeholder="e.g., Weekly Performance Report"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Report Type
                  </label>
                  <select
                    value={newReport.type}
                    onChange={(e) => setNewReport({ ...newReport, type: e.target.value as any })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>

              {newReport.type === "custom" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                      Start Date
                    </label>
                    <Input
                      type="date"
                      value={newReport.startDate}
                      onChange={(e) => setNewReport({ ...newReport, startDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                      End Date
                    </label>
                    <Input
                      type="date"
                      value={newReport.endDate}
                      onChange={(e) => setNewReport({ ...newReport, endDate: e.target.value })}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
                  Select Metrics
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {availableMetrics.map((metric) => (
                    <label key={metric.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={newReport.metrics.includes(metric.id)}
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

              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Schedule Email (optional)
                </label>
                <Input
                  type="email"
                  value={newReport.scheduleEmail}
                  onChange={(e) => setNewReport({ ...newReport, scheduleEmail: e.target.value })}
                  placeholder="email@example.com"
                />
                <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                  Receive scheduled reports via email
                </p>
              </div>

              <Button onClick={handleCreateReport}>Create Report</Button>
            </div>
          )}
        </div>

        {/* Reports List */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          {reports.length === 0 ? (
            <div className="p-8 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              No reports yet. Create your first report to get started.
            </div>
          ) : (
            <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
              {reports.map((report) => (
                <div key={report.id} className="p-6 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                          {report.name}
                        </h3>
                        <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                          {report.type}
                        </span>
                      </div>
                      <div className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-2">
                        <span>Date Range: {report.dateRange.start} to {report.dateRange.end}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {report.metrics.map((metric) => (
                          <span
                            key={metric}
                            className="text-xs bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary px-2 py-1 rounded"
                          >
                            {availableMetrics.find(m => m.id === metric)?.label || metric}
                          </span>
                        ))}
                      </div>
                      <div className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        {report.lastGenerated && (
                          <span>Last generated: {new Date(report.lastGenerated).toLocaleString()}</span>
                        )}
                        {report.scheduledFor && (
                          <span className="ml-4">Schedule: {report.scheduledFor}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => generateReport(report.id)}
                      >
                        Generate
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => exportReport(report.id)}
                      >
                        Export
                      </Button>
                      <button
                        onClick={() => deleteReport(report.id)}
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
