"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Business {
  id: string;
  name: string;
  aiEnabled?: boolean;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export default function AITestPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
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
      const data = await api.get<Business[]>("/businesses");
      setBusinesses(data);
      if (data.length > 0) {
        setSelectedBusiness(data[0].id);
        setBusinessId(data[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setError("Failed to load businesses");
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !selectedBusiness) return;

    const userMessage: Message = {
      role: "user",
      content: inputMessage,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");
    setLoading(true);
    setError("");

    try {
      // Create a test conversation ID for AI testing
      const testConversationId = `test-${Date.now()}`;

      const response = await api.post<{ response: string }>("/ai/generate", {
        businessId: selectedBusiness,
        conversationId: testConversationId,
        customerMessage: inputMessage,
        conversationHistory: messages.map((msg) => ({
          content: msg.content,
          senderType: msg.role === "user" ? "CUSTOMER" : "AI",
          timestamp: msg.timestamp,
        })),
      });

      const assistantMessage: Message = {
        role: "assistant",
        content: response.response,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      setError(err.message || "Failed to generate AI response");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearConversation = () => {
    setMessages([]);
    setError("");
  };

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
                AI Assistant Test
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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
            Test AI Assistant
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Chat with your AI assistant to test its responses and behavior
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-whatsapp-green rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                    AI Assistant
                  </h3>
                  <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    Powered by ReplyPilot AI
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <select
                  value={selectedBusiness}
                  onChange={(e) => setSelectedBusiness(e.target.value)}
                  className="px-3 py-1 text-sm border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg bg-whatsapp-white dark:bg-whatsapp-dark-input text-whatsapp-gray dark:text-whatsapp-dark-text"
                >
                  {businesses.map((business) => (
                    <option key={business.id} value={business.id}>
                      {business.name}
                    </option>
                  ))}
                </select>
                <Button variant="outline" size="sm" onClick={clearConversation}>
                  Clear Chat
                </Button>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="h-[500px] overflow-y-auto p-4 space-y-4 bg-whatsapp-chat-bg dark:bg-whatsapp-dark-bg">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                <div className="text-center">
                  <div className="w-16 h-16 bg-whatsapp-green rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                    </svg>
                  </div>
                  <p className="text-lg font-medium">Start a conversation</p>
                  <p className="text-sm mt-1">
                    Send a message to test the AI assistant
                  </p>
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg p-3 shadow-sm ${
                      message.role === "user"
                        ? "bg-whatsapp-light-green dark:bg-whatsapp-green-dark text-whatsapp-green-dark dark:text-white"
                        : "bg-whatsapp-white dark:bg-whatsapp-dark-card text-whatsapp-gray dark:text-whatsapp-dark-text"
                    }`}
                  >
                    <div className="text-sm mb-1">{message.content}</div>
                    <div className="text-xs opacity-70">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg p-3 shadow-sm">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-whatsapp-gray rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-whatsapp-gray rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                    <div className="w-2 h-2 bg-whatsapp-gray rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-white dark:bg-whatsapp-dark-card">
            <div className="flex gap-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type a message to test the AI..."
                disabled={loading || !selectedBusiness}
                className="flex-1"
              />
              <Button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim() || loading || !selectedBusiness}
              >
                {loading ? "Sending..." : "Send"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
