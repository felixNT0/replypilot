"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface InteractiveMessage {
  id: string;
  name: string;
  type: "buttons" | "list" | "cta";
  content: string;
  buttons?: { id: string; title: string; type: "reply" | "url" | "phone" }[];
  listItems?: { id: string; title: string; description?: string }[];
  ctaUrl?: string;
  ctaTitle?: string;
  createdAt: string;
}

export default function InteractivePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [messages, setMessages] = useState<InteractiveMessage[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<InteractiveMessage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [sendTarget, setSendTarget] = useState<{
    messageId: string;
    conversations: any[];
    conversationId: string;
    sending: boolean;
  } | null>(null);
  const [newMessage, setNewMessage] = useState({
    name: "",
    type: "buttons" as "buttons" | "list" | "cta",
    content: "",
    buttons: [{ id: "1", title: "Option 1", type: "reply" as const }],
    listItems: [{ id: "1", title: "Item 1", description: "" }],
    ctaUrl: "",
    ctaTitle: "",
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
        fetchMessages(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchMessages = async (businessId: string) => {
    try {
      const data = await api.get<any[]>(`/businesses/${businessId}/interactive`);
      const parsed = data.map((m) => ({
        ...m,
        buttons: typeof m.buttons === "string" ? JSON.parse(m.buttons) : m.buttons,
        listItems:
          typeof m.listItems === "string" ? JSON.parse(m.listItems) : m.listItems,
      }));
      setMessages(parsed);
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    } finally {
      setLoading(false);
    }
  };

  const openSendDialog = async (messageId: string) => {
    if (!businessId) return;
    try {
      const conversations = await api.get<any[]>(
        `/businesses/${businessId}/conversations`,
      );
      setSendTarget({
        messageId,
        conversations: conversations.filter((c) => c.mode === "HUMAN"),
        conversationId: "",
        sending: false,
      });
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    }
  };

  const handleSend = async () => {
    if (!businessId || !sendTarget?.conversationId) return;
    setSendTarget({ ...sendTarget, sending: true });
    try {
      await api.post(
        `/businesses/${businessId}/interactive/${sendTarget.messageId}/send`,
        { conversationId: sendTarget.conversationId },
      );
      setSendTarget(null);
      toast.success("Interactive message sent");
    } catch (error: any) {
      console.error("Failed to send interactive message:", error);
      toast.error(error.message || "Failed to send message");
      setSendTarget({ ...sendTarget, sending: false });
    }
  };

  const handleCreateMessage = async () => {
    if (!businessId || !newMessage.name || !newMessage.content) return;

    try {
      const message = await api.post<InteractiveMessage>(`/businesses/${businessId}/interactive`, {
        name: newMessage.name,
        type: newMessage.type,
        content: newMessage.content,
        buttons: newMessage.type === "buttons" ? JSON.stringify(newMessage.buttons) : undefined,
        listItems: newMessage.type === "list" ? JSON.stringify(newMessage.listItems) : undefined,
        ctaUrl: newMessage.type === "cta" ? newMessage.ctaUrl : undefined,
        ctaTitle: newMessage.type === "cta" ? newMessage.ctaTitle : undefined,
      });

      setMessages([message, ...messages]);
      setNewMessage({
        name: "",
        type: "buttons",
        content: "",
        buttons: [{ id: "1", title: "Option 1", type: "reply" }],
        listItems: [{ id: "1", title: "Item 1", description: "" }],
        ctaUrl: "",
        ctaTitle: "",
      });
      setIsCreating(false);
      toast.success("Interactive message created");
    } catch (error) {
      console.error("Failed to create message:", error);
      toast.error("Failed to create interactive message");
    }
  };

  const confirmDeleteMessage = async () => {
    if (!businessId || !deleteTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/interactive/${deleteTarget.id}`);
      setMessages(messages.filter(m => m.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Interactive message deleted");
    } catch (error) {
      console.error("Failed to delete message:", error);
      toast.error("Failed to delete message");
    } finally {
      setDeleting(false);
    }
  };

  const addButton = () => {
    setNewMessage({
      ...newMessage,
      buttons: [...newMessage.buttons, { id: Date.now().toString(), title: "", type: "reply" }],
    });
  };

  const updateButton = (index: number, field: string, value: string) => {
    const updatedButtons = [...newMessage.buttons];
    updatedButtons[index] = { ...updatedButtons[index], [field]: value };
    setNewMessage({ ...newMessage, buttons: updatedButtons });
  };

  const removeButton = (index: number) => {
    setNewMessage({
      ...newMessage,
      buttons: newMessage.buttons.filter((_, i) => i !== index),
    });
  };

  const addListItem = () => {
    setNewMessage({
      ...newMessage,
      listItems: [...newMessage.listItems, { id: Date.now().toString(), title: "", description: "" }],
    });
  };

  const updateListItem = (index: number, field: string, value: string) => {
    const updatedItems = [...newMessage.listItems];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setNewMessage({ ...newMessage, listItems: updatedItems });
  };

  const removeListItem = (index: number) => {
    setNewMessage({
      ...newMessage,
      listItems: newMessage.listItems.filter((_, i) => i !== index),
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "buttons": return "🔘";
      case "list": return "📋";
      case "cta": return "🔗";
      default: return "💬";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading interactive messages...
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
                Interactive Messages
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
            Interactive Messages
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Create messages with buttons, lists, and call-to-action links
          </p>
        </div>

        {/* Create Message */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Create Interactive Message
            </h3>
            <Button onClick={() => setIsCreating(!isCreating)}>
              {isCreating ? "Cancel" : "Create Message"}
            </Button>
          </div>

          {isCreating && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Message Name
                  </label>
                  <Input
                    value={newMessage.name}
                    onChange={(e) => setNewMessage({ ...newMessage, name: e.target.value })}
                    placeholder="e.g., Product Selection"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Message Type
                  </label>
                  <select
                    value={newMessage.type}
                    onChange={(e) => setNewMessage({ ...newMessage, type: e.target.value as any })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="buttons">Buttons</option>
                    <option value="list">List</option>
                    <option value="cta">Call to Action</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Message Content
                </label>
                <textarea
                  value={newMessage.content}
                  onChange={(e) => setNewMessage({ ...newMessage, content: e.target.value })}
                  className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  rows={3}
                  placeholder="Enter the message content..."
                />
              </div>

              {newMessage.type === "buttons" && (
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                      Buttons (max 3)
                    </label>
                    <Button size="sm" variant="outline" onClick={addButton}>
                      Add Button
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {newMessage.buttons.map((button, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          value={button.title}
                          onChange={(e) => updateButton(index, "title", e.target.value)}
                          placeholder="Button title"
                          className="flex-1"
                        />
                        <select
                          value={button.type}
                          onChange={(e) => updateButton(index, "type", e.target.value)}
                          className="px-3 py-2 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg bg-whatsapp-white dark:bg-whatsapp-dark-input text-whatsapp-gray dark:text-whatsapp-dark-text"
                        >
                          <option value="reply">Reply</option>
                          <option value="url">URL</option>
                          <option value="phone">Phone</option>
                        </select>
                        <button
                          onClick={() => removeButton(index)}
                          className="px-3 py-2 text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {newMessage.type === "list" && (
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                      List Items (max 10)
                    </label>
                    <Button size="sm" variant="outline" onClick={addListItem}>
                      Add Item
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {newMessage.listItems.map((item, index) => (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <Input
                          value={item.title}
                          onChange={(e) => updateListItem(index, "title", e.target.value)}
                          placeholder="Item title"
                        />
                        <Input
                          value={item.description || ""}
                          onChange={(e) => updateListItem(index, "description", e.target.value)}
                          placeholder="Description (optional)"
                        />
                        <button
                          onClick={() => removeListItem(index)}
                          className="px-3 py-2 text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {newMessage.type === "cta" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                      CTA Title
                    </label>
                    <Input
                      value={newMessage.ctaTitle}
                      onChange={(e) => setNewMessage({ ...newMessage, ctaTitle: e.target.value })}
                      placeholder="e.g., Visit Website"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                      CTA URL
                    </label>
                    <Input
                      value={newMessage.ctaUrl}
                      onChange={(e) => setNewMessage({ ...newMessage, ctaUrl: e.target.value })}
                      placeholder="https://example.com"
                    />
                  </div>
                </div>
              )}

              <Button onClick={handleCreateMessage}>Create Message</Button>
            </div>
          )}
        </div>

        {/* Messages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <span className="text-2xl">{getTypeIcon(message.type)}</span>
                  <div>
                    <h3 className="font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                      {message.name}
                    </h3>
                    <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                      {message.type}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setDeleteTarget(message)}
                  className="text-red-500 hover:text-red-700 text-sm"
                >
                  Delete
                </button>
              </div>
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-3">
                {message.content}
              </p>
              {message.buttons && (
                <div className="space-y-1">
                  {message.buttons.map((btn) => (
                    <div key={btn.id} className="text-xs bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary px-2 py-1 rounded">
                      {btn.title}
                    </div>
                  ))}
                </div>
              )}
              {message.listItems && (
                <div className="space-y-1">
                  {message.listItems.map((item) => (
                    <div key={item.id} className="text-xs bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary px-2 py-1 rounded">
                      {item.title}
                      {item.description && ` - ${item.description}`}
                    </div>
                  ))}
                </div>
              )}
              {message.ctaUrl && (
                <div className="text-xs bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary px-2 py-1 rounded mt-2">
                  🔗 {message.ctaTitle || message.ctaUrl}
                </div>
              )}
              <div className="mt-4 pt-3 border-t border-whatsapp-border dark:border-whatsapp-dark-border">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => openSendDialog(message.id)}
                >
                  Send to Conversation
                </Button>
              </div>
            </div>
          ))}
        </div>

        {messages.length === 0 && (
          <div className="text-center py-12 text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            <div className="text-6xl mb-4">💬</div>
            <p>No interactive messages yet. Create your first one to get started.</p>
          </div>
        )}
      </div>

      {/* Send Dialog */}
      {sendTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Send Interactive Message
            </h3>
            {sendTarget.conversations.length === 0 ? (
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-4">
                No human-mode conversations available. Take over a conversation
                in the inbox first.
              </p>
            ) : (
              <select
                value={sendTarget.conversationId}
                onChange={(e) =>
                  setSendTarget({
                    ...sendTarget,
                    conversationId: e.target.value,
                  })
                }
                className="w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg bg-whatsapp-white dark:bg-whatsapp-dark-input text-whatsapp-gray dark:text-whatsapp-dark-text mb-4"
              >
                <option value="">Select a conversation...</option>
                {sendTarget.conversations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.contact?.name || c.contact?.whatsappNumber || c.id}
                  </option>
                ))}
              </select>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setSendTarget(null)}
                disabled={sendTarget.sending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSend}
                disabled={!sendTarget.conversationId || sendTarget.sending}
              >
                {sendTarget.sending ? "Sending..." : "Send"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Interactive Message"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteMessage}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
