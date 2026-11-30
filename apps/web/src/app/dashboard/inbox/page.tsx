"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { useSocket } from "@/context/socket-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Message {
  id: string;
  content: string;
  direction: "INCOMING" | "OUTGOING";
  senderType: "CUSTOMER" | "AI" | "HUMAN";
  status: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  mode: "AI" | "HUMAN";
  status: "OPEN" | "NEEDS_ATTENTION" | "RESOLVED";
  contact: {
    id: string;
    whatsappNumber: string;
    name?: string;
  };
  messages: Message[];
  lastCustomerMessageAt?: string;
}

export default function InboxPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [businessId, setBusinessId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }

    fetchBusinesses();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router]);

  // Join business room when businessId is set
  useEffect(() => {
    if (socket && businessId) {
      socket.emit("join-business", { businessId });

      // Listen for new messages
      socket.on("new-message", (data) => {
        if (selectedConversation?.id === data.conversationId) {
          fetchConversations(businessId);
        }
      });

      // Listen for conversation updates
      socket.on("conversation-updated", (data) => {
        if (selectedConversation?.id === data.id) {
          setSelectedConversation(data);
        }
        fetchConversations(businessId);
      });

      return () => {
        socket.emit("leave-business", { businessId });
        socket.off("new-message");
        socket.off("conversation-updated");
      };
    }
  }, [socket, businessId, selectedConversation]);

  const fetchBusinesses = async () => {
    try {
      const businesses = await api.get<any[]>("/businesses");
      if (businesses.length > 0) {
        setBusinessId(businesses[0].id);
        fetchConversations(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversations = async (bid: string) => {
    try {
      const data = await api.get<Conversation[]>(
        `/businesses/${bid}/conversations`,
      );
      setConversations(data);
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    }
  };

  const selectConversation = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    try {
      const data = await api.get<Conversation>(
        `/businesses/${businessId}/conversations/${conversation.id}`,
      );
      setSelectedConversation(data);
    } catch (error) {
      console.error("Failed to fetch conversation details:", error);
    }
  };

  const sendMessage = async () => {
    if (!selectedConversation || !message.trim() || !businessId) return;

    try {
      await api.post<any>(
        `/businesses/${businessId}/conversations/${selectedConversation.id}/messages/send`,
        {
          content: message,
        },
      );
      setMessage("");
      // Refresh conversation
      await selectConversation(selectedConversation);
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const handleTakeover = async () => {
    if (!selectedConversation || !businessId) return;

    try {
      await api.post<any>(
        `/businesses/${businessId}/conversations/${selectedConversation.id}/takeover`,
        {
          escalationReason: "Manual takeover",
        },
      );
      await selectConversation(selectedConversation);
    } catch (error) {
      console.error("Failed to take over conversation:", error);
    }
  };

  const handleResumeAi = async () => {
    if (!selectedConversation || !businessId) return;

    try {
      await api.post<any>(
        `/businesses/${businessId}/conversations/${selectedConversation.id}/resume-ai`,
        {},
      );
      await selectConversation(selectedConversation);
    } catch (error) {
      console.error("Failed to resume AI:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading...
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
                Inbox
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
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          <div className="grid grid-cols-3 h-[calc(100vh-200px)]">
            {/* Conversation List */}
            <div className="col-span-1 border-r border-whatsapp-border dark:border-whatsapp-dark-border overflow-y-auto">
              <div className="p-4 border-b border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary">
                <Input
                  placeholder="Search conversations..."
                  className="w-full bg-whatsapp-white dark:bg-whatsapp-dark-tertiary border-whatsapp-border dark:border-whatsapp-dark-border"
                />
              </div>
              <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
                {conversations.length === 0 ? (
                  <div className="p-4 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    No conversations yet
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => selectConversation(conv)}
                      className={`p-4 cursor-pointer hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors ${
                        selectedConversation?.id === conv.id
                          ? "bg-whatsapp-accent dark:bg-whatsapp-dark-hover"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                          {conv.contact.name || conv.contact.whatsappNumber}
                        </span>
                        <span
                          className={`text-xs px-2 py-1 rounded-full font-medium ${
                            conv.mode === "AI"
                              ? "bg-whatsapp-light-green text-whatsapp-green-dark"
                              : "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                          }`}
                        >
                          {conv.mode}
                        </span>
                      </div>
                      <div className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        {conv.status}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Conversation Detail */}
            <div className="col-span-2 flex flex-col bg-whatsapp-chat-bg dark:bg-whatsapp-dark-bg">
              {selectedConversation ? (
                <>
                  <div className="p-4 border-b border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-white dark:bg-whatsapp-dark-card flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                        {selectedConversation.contact.name ||
                          selectedConversation.contact.whatsappNumber}
                      </h3>
                      <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        Mode: {selectedConversation.mode} | Status:{" "}
                        {selectedConversation.status}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {selectedConversation.mode === "AI" ? (
                        <Button onClick={handleTakeover} size="sm">
                          Take Over
                        </Button>
                      ) : (
                        <Button
                          onClick={handleResumeAi}
                          size="sm"
                          variant="outline"
                        >
                          Resume AI
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    {selectedConversation.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${
                          msg.direction === "INCOMING"
                            ? "justify-start"
                            : "justify-end"
                        }`}
                      >
                        <div
                          className={`max-w-[70%] rounded-lg p-3 shadow-sm ${
                            msg.direction === "INCOMING"
                              ? "bg-whatsapp-white dark:bg-whatsapp-dark-card text-whatsapp-gray dark:text-whatsapp-dark-text"
                              : "bg-whatsapp-light-green dark:bg-whatsapp-green-dark text-whatsapp-green-dark dark:text-white"
                          }`}
                        >
                          <div className="text-sm mb-1">{msg.content}</div>
                          <div className="text-xs opacity-70 flex items-center justify-end gap-1">
                            <span>{msg.senderType}</span>
                            <span>•</span>
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 border-t border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-white dark:bg-whatsapp-dark-card">
                    <div className="flex gap-2">
                      <Input
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type a message..."
                        onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                        disabled={selectedConversation.mode === "AI"}
                        className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-tertiary border-whatsapp-border dark:border-whatsapp-dark-border"
                      />
                      <Button
                        onClick={sendMessage}
                        disabled={
                          !message.trim() || selectedConversation.mode === "AI"
                        }
                      >
                        Send
                      </Button>
                    </div>
                    {selectedConversation.mode === "AI" && (
                      <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-2">
                        AI mode is active. Take over the conversation to send
                        manual messages.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  Select a conversation to view messages
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
