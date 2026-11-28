"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface AutoReply {
  id: string;
  keyword: string;
  response: string;
  isActive: boolean;
  matchType: "exact" | "contains" | "startsWith";
  createdAt: string;
}

interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  isActive: boolean;
}

export default function AutoRepliesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [autoReplies, setAutoReplies] = useState<AutoReply[]>([]);
  const [faqs, setFAQs] = useState<FAQ[]>([]);
  const [activeTab, setActiveTab] = useState<"replies" | "faqs">("replies");
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newReply, setNewReply] = useState({
    keyword: "",
    response: "",
    matchType: "contains" as "exact" | "contains" | "startsWith",
  });
  const [newFAQ, setNewFAQ] = useState({
    question: "",
    answer: "",
    category: "general",
  });

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchData();
  }, [user, router]);

  const fetchData = async () => {
    try {
      // Mock data
      const mockReplies: AutoReply[] = [
        {
          id: "1",
          keyword: "hello",
          response: "Hi there! How can I help you today?",
          isActive: true,
          matchType: "contains",
          createdAt: "2024-01-01",
        },
        {
          id: "2",
          keyword: "price",
          response: "Our prices vary by product. What are you looking for?",
          isActive: true,
          matchType: "contains",
          createdAt: "2024-01-02",
        },
        {
          id: "3",
          keyword: "hours",
          response: "We're open Monday-Friday 9AM-5PM, Saturday 10AM-3PM.",
          isActive: false,
          matchType: "exact",
          createdAt: "2024-01-03",
        },
      ];

      const mockFAQs: FAQ[] = [
        {
          id: "1",
          question: "What are your business hours?",
          answer: "We're open Monday-Friday 9AM-5PM, Saturday 10AM-3PM.",
          category: "general",
          isActive: true,
        },
        {
          id: "2",
          question: "How do I track my order?",
          answer: "You can track your order using the tracking number we send you via email.",
          category: "orders",
          isActive: true,
        },
        {
          id: "3",
          question: "What is your return policy?",
          answer: "We offer a 30-day return policy for all unused items in original packaging.",
          category: "policy",
          isActive: true,
        },
      ];

      setAutoReplies(mockReplies);
      setFAQs(mockFAQs);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddReply = () => {
    if (!newReply.keyword || !newReply.response) return;

    const reply: AutoReply = {
      id: Date.now().toString(),
      keyword: newReply.keyword,
      response: newReply.response,
      isActive: true,
      matchType: newReply.matchType,
      createdAt: new Date().toISOString(),
    };

    setAutoReplies([...autoReplies, reply]);
    setNewReply({ keyword: "", response: "", matchType: "contains" });
    setIsAdding(false);
  };

  const handleAddFAQ = () => {
    if (!newFAQ.question || !newFAQ.answer) return;

    const faq: FAQ = {
      id: Date.now().toString(),
      question: newFAQ.question,
      answer: newFAQ.answer,
      category: newFAQ.category,
      isActive: true,
    };

    setFAQs([...faqs, faq]);
    setNewFAQ({ question: "", answer: "", category: "general" });
    setIsAdding(false);
  };

  const toggleReplyStatus = (id: string) => {
    setAutoReplies(autoReplies.map(r => 
      r.id === id ? { ...r, isActive: !r.isActive } : r
    ));
  };

  const toggleFAQStatus = (id: string) => {
    setFAQs(faqs.map(f => 
      f.id === id ? { ...f, isActive: !f.isActive } : f
    ));
  };

  const deleteReply = (id: string) => {
    setAutoReplies(autoReplies.filter(r => r.id !== id));
  };

  const deleteFAQ = (id: string) => {
    setFAQs(faqs.filter(f => f.id !== id));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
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
                Auto-Replies & FAQs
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
        {/* Tabs */}
        <div className="flex space-x-1 mb-6 bg-whatsapp-white dark:bg-whatsapp-dark-card p-1 rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border">
          <button
            onClick={() => setActiveTab("replies")}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "replies"
                ? "bg-whatsapp-green text-white"
                : "text-whatsapp-gray dark:text-whatsapp-dark-text hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-secondary"
            }`}
          >
            Auto-Replies ({autoReplies.length})
          </button>
          <button
            onClick={() => setActiveTab("faqs")}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "faqs"
                ? "bg-whatsapp-green text-white"
                : "text-whatsapp-gray dark:text-whatsapp-dark-text hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-secondary"
            }`}
          >
            FAQs ({faqs.length})
          </button>
        </div>

        <div className="mb-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
              {activeTab === "replies" ? "Auto-Replies" : "FAQs"}
            </h2>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              {activeTab === "replies"
                ? "Automatically respond to keywords in customer messages"
                : "Frequently asked questions and answers"}
            </p>
          </div>
          <Button onClick={() => setIsAdding(!isAdding)}>
            {isAdding ? "Cancel" : "Add New"}
          </Button>
        </div>

        {isAdding && activeTab === "replies" && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Add Auto-Reply
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Keyword
                  </label>
                  <Input
                    value={newReply.keyword}
                    onChange={(e) => setNewReply({ ...newReply, keyword: e.target.value })}
                    placeholder="e.g., hello, price, hours"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Match Type
                  </label>
                  <select
                    value={newReply.matchType}
                    onChange={(e) => setNewReply({ ...newReply, matchType: e.target.value as any })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="exact">Exact Match</option>
                    <option value="contains">Contains</option>
                    <option value="startsWith">Starts With</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Response Message
                </label>
                <textarea
                  value={newReply.response}
                  onChange={(e) => setNewReply({ ...newReply, response: e.target.value })}
                  className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  rows={3}
                  placeholder="Enter the auto-reply message"
                />
              </div>
              <Button onClick={handleAddReply}>Add Auto-Reply</Button>
            </div>
          </div>
        )}

        {isAdding && activeTab === "faqs" && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Add FAQ
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Question
                  </label>
                  <Input
                    value={newFAQ.question}
                    onChange={(e) => setNewFAQ({ ...newFAQ, question: e.target.value })}
                    placeholder="e.g., What are your business hours?"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Category
                  </label>
                  <select
                    value={newFAQ.category}
                    onChange={(e) => setNewFAQ({ ...newFAQ, category: e.target.value })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="general">General</option>
                    <option value="orders">Orders</option>
                    <option value="shipping">Shipping</option>
                    <option value="policy">Policy</option>
                    <option value="technical">Technical</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Answer
                </label>
                <textarea
                  value={newFAQ.answer}
                  onChange={(e) => setNewFAQ({ ...newFAQ, answer: e.target.value })}
                  className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  rows={3}
                  placeholder="Enter the answer to the question"
                />
              </div>
              <Button onClick={handleAddFAQ}>Add FAQ</Button>
            </div>
          </div>
        )}

        {activeTab === "replies" && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
            {autoReplies.length === 0 ? (
              <div className="p-8 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                No auto-replies configured. Add your first auto-reply to get started.
              </div>
            ) : (
              <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
                {autoReplies.map((reply) => (
                  <div key={reply.id} className="p-4 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <span className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                            {reply.keyword}
                          </span>
                          <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                            {reply.matchType}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            reply.isActive
                              ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
                          }`}>
                            {reply.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                          {reply.response}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => toggleReplyStatus(reply.id)}
                          className={`px-3 py-1 text-xs rounded ${
                            reply.isActive
                              ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
                              : "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                          }`}
                        >
                          {reply.isActive ? "Disable" : "Enable"}
                        </button>
                        <button
                          onClick={() => deleteReply(reply.id)}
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
        )}

        {activeTab === "faqs" && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
            {faqs.length === 0 ? (
              <div className="p-8 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                No FAQs configured. Add your first FAQ to get started.
              </div>
            ) : (
              <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
                {faqs.map((faq) => (
                  <div key={faq.id} className="p-4 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <span className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                            {faq.question}
                          </span>
                          <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                            {faq.category}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            faq.isActive
                              ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
                          }`}>
                            {faq.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                          {faq.answer}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => toggleFAQStatus(faq.id)}
                          className={`px-3 py-1 text-xs rounded ${
                            faq.isActive
                              ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
                              : "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                          }`}
                        >
                          {faq.isActive ? "Disable" : "Enable"}
                        </button>
                        <button
                          onClick={() => deleteFAQ(faq.id)}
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
        )}
      </div>
    </div>
  );
}
