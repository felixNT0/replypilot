"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface MessageTemplate {
  id: string;
  name: string;
  category: string;
  content: string;
  variables?: string[];
  createdAt: string;
}

export default function TemplatesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: "",
    category: "general",
    content: "",
    variables: "",
  });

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
        fetchTemplates(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchTemplates = async (bid: string) => {
    try {
      // Mock data - in real implementation, this would come from API
      const mockTemplates: MessageTemplate[] = [
        {
          id: "1",
          name: "Welcome Message",
          category: "greetings",
          content: "Hello! Welcome to our business. How can I help you today?",
          variables: ["name"],
          createdAt: "2024-01-01",
        },
        {
          id: "2",
          name: "Order Confirmation",
          category: "orders",
          content: "Your order #{{orderId}} has been confirmed. We'll notify you when it ships.",
          variables: ["orderId"],
          createdAt: "2024-01-02",
        },
        {
          id: "3",
          name: "FAQ - Shipping",
          category: "faq",
          content: "We ship to all locations. Standard shipping takes 3-5 business days.",
          variables: [],
          createdAt: "2024-01-03",
        },
      ];
      setTemplates(mockTemplates);
    } catch (error) {
      console.error("Failed to fetch templates:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTemplate = async () => {
    if (!businessId || !newTemplate.name || !newTemplate.content) return;

    try {
      // In real implementation, this would call API
      const template: MessageTemplate = {
        id: Date.now().toString(),
        name: newTemplate.name,
        category: newTemplate.category,
        content: newTemplate.content,
        variables: newTemplate.variables.split(",").map(v => v.trim()).filter(v => v),
        createdAt: new Date().toISOString(),
      };
      
      setTemplates([...templates, template]);
      setNewTemplate({ name: "", category: "general", content: "", variables: "" });
      setIsAdding(false);
    } catch (error) {
      console.error("Failed to add template:", error);
    }
  };

  const deleteTemplate = async (id: string) => {
    try {
      // In real implementation, this would call API
      setTemplates(templates.filter(t => t.id !== id));
    } catch (error) {
      console.error("Failed to delete template:", error);
    }
  };

  const categories = ["general", "greetings", "orders", "faq", "support", "marketing"];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading templates...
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
                Message Templates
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
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Message Templates
            </h2>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              {templates.length} templates
            </p>
          </div>
          <Button onClick={() => setIsAdding(!isAdding)}>
            {isAdding ? "Cancel" : "Add Template"}
          </Button>
        </div>

        {isAdding && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Add New Template
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Template Name
                  </label>
                  <Input
                    value={newTemplate.name}
                    onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                    placeholder="e.g., Welcome Message"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Category
                  </label>
                  <select
                    value={newTemplate.category}
                    onChange={(e) => setNewTemplate({ ...newTemplate, category: e.target.value })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Message Content
                </label>
                <textarea
                  value={newTemplate.content}
                  onChange={(e) => setNewTemplate({ ...newTemplate, content: e.target.value })}
                  className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  rows={4}
                  placeholder="Enter your message template. Use {{variable}} for dynamic content."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Variables (comma-separated)
                </label>
                <Input
                  value={newTemplate.variables}
                  onChange={(e) => setNewTemplate({ ...newTemplate, variables: e.target.value })}
                  placeholder="e.g., name, orderId, email"
                />
                <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                  These will be replaced with actual values when sending
                </p>
              </div>
              <Button onClick={handleAddTemplate}>Add Template</Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <div
              key={template.id}
              className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                    {template.name}
                  </h3>
                  <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                    {template.category}
                  </span>
                </div>
                <button
                  onClick={() => deleteTemplate(template.id)}
                  className="text-red-500 hover:text-red-700 text-sm"
                >
                  Delete
                </button>
              </div>
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-3 line-clamp-3">
                {template.content}
              </p>
              {template.variables && template.variables.length > 0 && (
                <div className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  Variables: {template.variables.join(", ")}
                </div>
              )}
              <div className="mt-4 pt-3 border-t border-whatsapp-border dark:border-whatsapp-dark-border">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    // Copy to clipboard
                    navigator.clipboard.writeText(template.content);
                  }}
                >
                  Copy Template
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
