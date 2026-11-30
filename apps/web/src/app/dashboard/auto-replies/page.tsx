"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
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
  const { toast } = useToast();
  const router = useRouter();
  const [autoReplies, setAutoReplies] = useState<AutoReply[]>([]);
  const [faqs, setFAQs] = useState<FAQ[]>([]);
  const [deleteReplyTarget, setDeleteReplyTarget] = useState<AutoReply | null>(null);
  const [deleteFAQTarget, setDeleteFAQTarget] = useState<FAQ | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<"replies" | "faqs">("replies");
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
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
    fetchBusinesses();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router]);

  const fetchBusinesses = async () => {
    try {
      const businesses = await api.get<any[]>("/businesses");
      if (businesses.length > 0) {
        setBusinessId(businesses[0].id);
        fetchData(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchData = async (businessId: string) => {
    try {
      const [replies, faqs] = await Promise.all([
        api.get<AutoReply[]>(`/businesses/${businessId}/auto-replies`),
        api.get<FAQ[]>(`/businesses/${businessId}/faqs`),
      ]);
      setAutoReplies(replies);
      setFAQs(faqs);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddReply = async () => {
    if (!businessId || !newReply.keyword || !newReply.response) return;

    try {
      const reply = await api.post<AutoReply>(`/businesses/${businessId}/auto-replies`, {
        keyword: newReply.keyword,
        response: newReply.response,
        matchType: newReply.matchType,
      });

      setAutoReplies([...autoReplies, reply]);
      setNewReply({ keyword: "", response: "", matchType: "contains" });
      setIsAdding(false);
      toast.success("Auto-reply added");
    } catch (error) {
      console.error("Failed to add auto-reply:", error);
      toast.error("Failed to add auto-reply");
    }
  };

  const handleAddFAQ = async () => {
    if (!businessId || !newFAQ.question || !newFAQ.answer) return;

    try {
      const faq = await api.post<FAQ>(`/businesses/${businessId}/faqs`, {
        question: newFAQ.question,
        answer: newFAQ.answer,
        category: newFAQ.category,
      });

      setFAQs([...faqs, faq]);
      setNewFAQ({ question: "", answer: "", category: "general" });
      setIsAdding(false);
      toast.success("FAQ added");
    } catch (error) {
      console.error("Failed to add FAQ:", error);
      toast.error("Failed to add FAQ");
    }
  };

  const toggleReplyStatus = async (id: string) => {
    if (!businessId) return;

    try {
      const reply = autoReplies.find(r => r.id === id);
      if (!reply) return;

      const updated = await api.put<AutoReply>(`/businesses/${businessId}/auto-replies/${id}`, {
        isActive: !reply.isActive,
      });

      setAutoReplies(autoReplies.map(r => r.id === id ? updated : r));
      toast.success(updated.isActive ? "Auto-reply enabled" : "Auto-reply disabled");
    } catch (error) {
      console.error("Failed to toggle reply status:", error);
      toast.error("Failed to update auto-reply");
    }
  };

  const toggleFAQStatus = async (id: string) => {
    if (!businessId) return;

    try {
      const faq = faqs.find(f => f.id === id);
      if (!faq) return;

      const updated = await api.put<FAQ>(`/businesses/${businessId}/faqs/${id}`, {
        isActive: !faq.isActive,
      });

      setFAQs(faqs.map(f => f.id === id ? updated : f));
      toast.success(updated.isActive ? "FAQ enabled" : "FAQ disabled");
    } catch (error) {
      console.error("Failed to toggle FAQ status:", error);
      toast.error("Failed to update FAQ");
    }
  };

  const confirmDeleteReply = async () => {
    if (!businessId || !deleteReplyTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/auto-replies/${deleteReplyTarget.id}`);
      setAutoReplies(autoReplies.filter(r => r.id !== deleteReplyTarget.id));
      setDeleteReplyTarget(null);
      toast.success("Auto-reply deleted");
    } catch (error) {
      console.error("Failed to delete auto-reply:", error);
      toast.error("Failed to delete auto-reply");
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteFAQ = async () => {
    if (!businessId || !deleteFAQTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/faqs/${deleteFAQTarget.id}`);
      setFAQs(faqs.filter(f => f.id !== deleteFAQTarget.id));
      setDeleteFAQTarget(null);
      toast.success("FAQ deleted");
    } catch (error) {
      console.error("Failed to delete FAQ:", error);
      toast.error("Failed to delete FAQ");
    } finally {
      setDeleting(false);
    }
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
                          onClick={() => setDeleteReplyTarget(reply)}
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
                          onClick={() => setDeleteFAQTarget(faq)}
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

      <ConfirmDialog
        open={deleteReplyTarget !== null}
        title="Delete Auto-Reply"
        message={`Are you sure you want to delete the auto-reply for "${deleteReplyTarget?.keyword}"?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteReply}
        onCancel={() => setDeleteReplyTarget(null)}
        loading={deleting}
      />
      <ConfirmDialog
        open={deleteFAQTarget !== null}
        title="Delete FAQ"
        message={`Are you sure you want to delete the FAQ "${deleteFAQTarget?.question}"?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteFAQ}
        onCancel={() => setDeleteFAQTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
