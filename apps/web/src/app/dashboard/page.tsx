"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/page-loader";

export default function DashboardPage() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
      <nav className="bg-whatsapp-white dark:bg-whatsapp-dark-card shadow-sm border-b border-whatsapp-border dark:border-whatsapp-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-whatsapp-green">
                ReplyPilot
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="p-2 rounded-full bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary hover:bg-whatsapp-gray/20 dark:hover:bg-whatsapp-dark-hover/10 transition-colors"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? (
                  <svg
                    className="w-5 h-5 text-yellow-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5 text-whatsapp-gray dark:text-whatsapp-dark-text"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                  </svg>
                )}
              </button>
              <Button onClick={logout} variant="outline" size="sm">
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
            Dashboard
          </h2>
          <p className="mt-2 text-base text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Welcome back, {user.firstName || user.email}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-whatsapp-light-green dark:bg-whatsapp-green-dark/20 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-whatsapp-green-dark dark:text-whatsapp-green"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
              Inbox
            </h3>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-4">
              View and manage customer conversations
            </p>
            <Button
              className="w-full"
              onClick={() => router.push("/dashboard/inbox")}
            >
              Go to Inbox
            </Button>
          </div>

          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-blue-600 dark:text-blue-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
              Contacts
            </h3>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-4">
              Manage your customer contacts
            </p>
            <Button
              className="w-full"
              onClick={() => router.push("/dashboard/contacts")}
            >
              Manage Contacts
            </Button>
          </div>

          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-purple-600 dark:text-purple-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-2">
              Settings
            </h3>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-4">
              Configure your business and AI settings
            </p>
            <Button
              className="w-full"
              onClick={() => router.push("/dashboard/settings")}
            >
              Open Settings
            </Button>
          </div>
        </div>

        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Button
              className="w-full"
              onClick={() => router.push("/dashboard/business/new")}
            >
              Create New Business
            </Button>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => router.push("/dashboard/whatsapp")}
            >
              Configure WhatsApp
            </Button>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => router.push("/dashboard/ai-test")}
            >
              Test AI Assistant
            </Button>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => router.push("/dashboard/analytics")}
            >
              View Analytics
            </Button>
          </div>
        </div>

        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Features
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => router.push("/dashboard/contacts")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">👥</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Contacts</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Manage customers</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/templates")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">📝</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Templates</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Message templates</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/auto-replies")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">🤖</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Auto-Replies</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">FAQs & automation</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/segmentation")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">🎯</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Segmentation</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Tags & groups</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/history")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">📋</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">History</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Conversations</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/analytics")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">📊</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Analytics</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Metrics & reports</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/team")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">👥</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Team</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Manage team members</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/broadcast")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">📢</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Broadcast</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Send bulk messages</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/media")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">🖼️</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Media</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Files & images</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/interactive")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">🔘</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Interactive</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Buttons & lists</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/reports")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">📈</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Reports</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Custom reports</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/privacy")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">🔒</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Privacy</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">GDPR & compliance</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/settings")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">⚙️</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Settings</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Configuration</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/inbox")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">💬</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Inbox</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Live chat</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/sentiment")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">😊</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Sentiment</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">AI analysis</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/routing")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">🎯</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Routing</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Smart assignment</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/translation")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">🌐</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Translation</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Multi-language</p>
            </button>
            <button
              onClick={() => router.push("/dashboard/insights")}
              className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors text-left"
            >
              <div className="text-2xl mb-2">💡</div>
              <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">Insights</h4>
              <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">AI recommendations</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
