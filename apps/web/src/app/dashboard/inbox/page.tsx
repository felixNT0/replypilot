"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { useSocket } from "@/context/socket-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/page-loader";
import { getBusinesses } from "@/lib/business";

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
  sla?: { breached: boolean; responseSeconds: number | null };
  csatRating?: number | null;
  typingById?: string | null;
}

interface InternalNote {
  id: string;
  content: string;
  author: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
  createdAt: string;
}

export default function InboxPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { toast } = useToast();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Record<string, { userId: string; name?: string }>>({});
  const [templates, setTemplates] = useState<{ id: string; name: string; content: string }[]>([]);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [notes, setNotes] = useState<InternalNote[]>([]);
  const [noteText, setNoteText] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [deleteNoteTarget, setDeleteNoteTarget] = useState<InternalNote | null>(null);
  const [deletingNote, setDeletingNote] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      socket.on("conversation:typing", (data: { conversationId: string; userId: string; active: boolean }) => {
        setTypingUsers((prev) => {
          const next = { ...prev };
          if (data.active) {
            next[data.conversationId] = { userId: data.userId };
          } else {
            delete next[data.conversationId];
          }
          return next;
        });
      });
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
        socket.off("conversation:typing");
      };
    }
  }, [socket, businessId, selectedConversation]);

  const fetchBusinesses = async () => {
    try {
      const businesses = await getBusinesses();
      if (businesses.length > 0) {
        const bid = businesses[0].id;
        setBusinessId(bid);
        api.get<{ id: string; name: string; content: string }[]>(`/businesses/${bid}/templates`)
          .then(setTemplates)
          .catch(() => {});
        fetchConversations(bid);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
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
    signalTyping(false);
    setSelectedConversation(conversation);
    setShowNotes(false);
    try {
      const data = await api.get<Conversation>(
        `/businesses/${businessId}/conversations/${conversation.id}`,
      );
      setSelectedConversation(data);
      fetchNotes(conversation.id);
    } catch (error) {
      console.error("Failed to fetch conversation details:", error);
    }
  };

  const fetchNotes = async (conversationId: string) => {
    if (!businessId) return;
    try {
      const data = await api.get<InternalNote[]>(
        `/businesses/${businessId}/conversations/${conversationId}/notes`,
      );
      setNotes(data);
    } catch (error) {
      console.error("Failed to fetch notes:", error);
    }
  };

  const addNote = async () => {
    if (!selectedConversation || !noteText.trim() || !businessId) return;
    try {
      await api.post(
        `/businesses/${businessId}/conversations/${selectedConversation.id}/notes`,
        { content: noteText.trim() },
      );
      setNoteText("");
      fetchNotes(selectedConversation.id);
      toast.success("Note added");
    } catch (error) {
      console.error("Failed to add note:", error);
      toast.error("Failed to add note");
    }
  };

  const confirmDeleteNote = async () => {
    if (!selectedConversation || !businessId || !deleteNoteTarget) return;

    setDeletingNote(true);
    try {
      await api.delete(
        `/businesses/${businessId}/conversations/${selectedConversation.id}/notes/${deleteNoteTarget.id}`,
      );
      fetchNotes(selectedConversation.id);
      setDeleteNoteTarget(null);
      toast.success("Note deleted");
    } catch (error) {
      console.error("Failed to delete note:", error);
      toast.error("Failed to delete note");
    } finally {
      setDeletingNote(false);
    }
  };

  const lastTypingSignal = useRef(0);
  const stopTypingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const signalTyping = (active: boolean) => {
    if (!businessId || !selectedConversation) return;
    api.post(
      `/businesses/${businessId}/conversations/${selectedConversation.id}/typing`,
      { active },
    ).catch(() => {});
  };

  const handleComposerChange = (value: string) => {
    setMessage(value);
    if (!value.trim() || !selectedConversation) return;
    const now = Date.now();
    if (now - lastTypingSignal.current > 3000) {
      lastTypingSignal.current = now;
      signalTyping(true);
    }
    if (stopTypingTimer.current) clearTimeout(stopTypingTimer.current);
    stopTypingTimer.current = setTimeout(() => signalTyping(false), 5000);
  };

  const sendMessage = async () => {
    if (!selectedConversation || !message.trim() || !businessId) return;

    signalTyping(false);
    if (stopTypingTimer.current) clearTimeout(stopTypingTimer.current);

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
      toast.success("Message sent");
    } catch (error) {
      console.error("Failed to send message:", error);
      toast.error("Failed to send message");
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
      toast.success("Conversation taken over");
    } catch (error) {
      console.error("Failed to take over conversation:", error);
      toast.error("Failed to take over conversation");
    }
  };

  const handleMediaUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedConversation || !businessId) return;

    const type = file.type.startsWith("image/")
      ? "image"
      : file.type.startsWith("video/")
        ? "video"
        : file.type.startsWith("audio/")
          ? "audio"
          : "document";

    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);
      const uploaded = await api.upload<{ url: string }>(
        `/businesses/${businessId}/media/upload`,
        formData,
      );

      await api.post(
        `/businesses/${businessId}/conversations/${selectedConversation.id}/messages/send-media`,
        {
          mediaUrl: uploaded.url,
          type,
          caption: message.trim() || undefined,
          filename: file.name,
        },
      );
      setMessage("");
      await selectConversation(selectedConversation);
      toast.success("Media sent");
    } catch (error) {
      console.error("Failed to send media:", error);
      toast.error("Failed to send media");
    } finally {
      setUploadingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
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
      toast.success("AI mode resumed");
    } catch (error) {
      console.error("Failed to resume AI:", error);
      toast.error("Failed to resume AI");
    }
  };

  const exportConversation = async () => {
    if (!selectedConversation || !businessId) return;
    try {
      const data = await api.get<any>(
        `/businesses/${businessId}/conversations/${selectedConversation.id}/export`,
      );
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `conversation-${selectedConversation.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Conversation exported");
    } catch {
      toast.error("Export failed");
    }
  };

  const recordCsat = async (rating: number) => {
    if (!selectedConversation || !businessId) return;
    try {
      await api.post(
        `/businesses/${businessId}/conversations/${selectedConversation.id}/csat`,
        { rating },
      );
      setSelectedConversation({ ...selectedConversation, csatRating: rating });
      toast.success(`CSAT recorded: ${rating}/5`);
    } catch {
      toast.error("Failed to record rating");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 h-[calc(100vh-140px)]">
              <div className="border-r border-whatsapp-border dark:border-whatsapp-dark-border p-4 space-y-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-2/3" />
                      <Skeleton className="h-2.5 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="col-span-2 hidden lg:block p-6 space-y-4">
                <Skeleton className="h-4 w-1/3" />
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className={`h-12 ${i % 2 ? "w-2/3 ml-auto" : "w-1/2"}`} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
      <nav className="bg-whatsapp-white dark:bg-whatsapp-dark-card shadow-sm border-b border-whatsapp-border dark:border-whatsapp-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-whatsapp-green-dark dark:text-whatsapp-green">
                Inbox
              </h1>
            </div>
            <div className="flex items-center space-x-4">
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-3 h-[calc(100vh-200px)]">
            {/* Conversation List */}
            <div className={`col-span-1 border-r border-whatsapp-border dark:border-whatsapp-dark-border overflow-y-auto ${selectedConversation ? "hidden lg:block" : ""}`}>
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
                        <span className="flex items-center gap-1">
                        {conv.sla?.breached && (
                          <span className="text-xs px-2 py-1 rounded-full font-medium bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                            SLA
                          </span>
                        )}
                        <span
                          className={`text-xs px-2 py-1 rounded-full font-medium ${
                            conv.mode === "AI"
                              ? "bg-whatsapp-light-green dark:bg-whatsapp-green-dark/30 text-whatsapp-green-dark dark:text-whatsapp-green"
                              : "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                          }`}
                        >
                          {conv.mode}
                        </span>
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
            <div className={`col-span-1 lg:col-span-2 flex-col bg-whatsapp-chat-bg dark:bg-whatsapp-dark-bg relative ${selectedConversation ? "flex" : "hidden lg:flex"}`}>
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
                        {typingUsers[selectedConversation.id] && typingUsers[selectedConversation.id].userId !== user?.id && (
                          <span className="ml-2 text-whatsapp-green-dark dark:text-whatsapp-green animate-pulse">
                            · someone is replying…
                          </span>
                        )}
                      </p>
                      {typingUsers[selectedConversation.id] && typingUsers[selectedConversation.id].userId !== user?.id && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                          ⚠ Another agent appears to be composing a reply — coordinate to avoid duplicates.
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2 items-center">
                      <div className="flex items-center gap-1" title="CSAT rating">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => recordCsat(n)}
                            className={`text-sm ${
                              (selectedConversation.csatRating ?? 0) >= n
                                ? "text-yellow-400"
                                : "text-gray-300 dark:text-gray-600"
                            } hover:scale-110 transition-transform`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={exportConversation}
                        title="Export conversation"
                      >
                        Export
                      </Button>
                      <button
                        type="button"
                        onClick={() => setSelectedConversation(null)}
                        className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover"
                        aria-label="Back to conversations"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
                      </button>
                      <Button
                        onClick={() => setShowNotes(!showNotes)}
                        size="sm"
                        variant="outline"
                      >
                        Notes{notes.length > 0 ? ` (${notes.length})` : ""}
                      </Button>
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
                            {msg.direction === "OUTGOING" && (
                              <span
                                className={
                                  msg.status === "READ"
                                    ? "text-blue-400"
                                    : ""
                                }
                                title={msg.status}
                              >
                                {msg.status === "READ" ? "✓✓" : msg.status === "DELIVERED" ? "✓✓" : "✓"}
                              </span>
                            )}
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

                  {showNotes && (
                    <div className="absolute right-0 top-0 bottom-0 w-80 bg-whatsapp-white dark:bg-whatsapp-dark-card border-l border-whatsapp-border dark:border-whatsapp-dark-border flex flex-col z-10 shadow-lg">
                      <div className="p-4 border-b border-whatsapp-border dark:border-whatsapp-dark-border flex items-center justify-between">
                        <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                          Internal Notes
                        </h4>
                        <button
                          onClick={() => setShowNotes(false)}
                          className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text hover:text-whatsapp-gray dark:hover:text-whatsapp-dark-text"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {notes.length === 0 ? (
                          <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text text-center py-8">
                            No notes yet. Add one to collaborate with your team.
                          </p>
                        ) : (
                          notes.map((note) => (
                            <div
                              key={note.id}
                              className="bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-lg p-3"
                            >
                              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-text whitespace-pre-wrap">
                                {note.content}
                              </p>
                              <div className="flex items-center justify-between mt-2">
                                <span className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                                  {note.author.firstName || note.author.email}{" "}
                                  • {new Date(note.createdAt).toLocaleString()}
                                </span>
                                <button
                                  onClick={() => setDeleteNoteTarget(note)}
                                  className="text-xs text-red-500 hover:text-red-600"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="p-4 border-t border-whatsapp-border dark:border-whatsapp-dark-border">
                        <textarea
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Add a note for your team..."
                          className="w-full px-3 py-2 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg text-sm bg-whatsapp-light-gray dark:bg-whatsapp-dark-tertiary text-whatsapp-gray dark:text-whatsapp-dark-text resize-none"
                          rows={3}
                        />
                        <Button
                          onClick={addNote}
                          size="sm"
                          className="w-full mt-2"
                          disabled={!noteText.trim()}
                        >
                          Add Note
                        </Button>
                      </div>
                    </div>
                  )}

                  {showQuickReplies && templates.length > 0 && (
                    <div className="px-4 pb-2 bg-whatsapp-white dark:bg-whatsapp-dark-card">
                      <div className="border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border max-h-48 overflow-y-auto">
                        {templates.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setMessage(t.content);
                              setShowQuickReplies(false);
                            }}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover text-whatsapp-gray dark:text-whatsapp-dark-text"
                          >
                            <span className="font-medium">{t.name}</span>
                            <span className="block text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text truncate">
                              {t.content}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="p-4 border-t border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-white dark:bg-whatsapp-dark-card">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                      className="hidden"
                      onChange={handleMediaUpload}
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowQuickReplies(!showQuickReplies)}
                        disabled={selectedConversation.mode === "AI"}
                        title="Quick replies"
                      >
                        ⚡
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={
                          selectedConversation.mode === "AI" || uploadingMedia
                        }
                        title="Send media"
                      >
                        {uploadingMedia ? "..." : "📎"}
                      </Button>
                      <Input
                        value={message}
                        onChange={(e) => handleComposerChange(e.target.value)}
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

      <ConfirmDialog
        open={deleteNoteTarget !== null}
        title="Delete Note"
        message="Are you sure you want to delete this internal note?"
        confirmLabel="Delete"
        onConfirm={confirmDeleteNote}
        onCancel={() => setDeleteNoteTarget(null)}
        loading={deletingNote}
      />
    </div>
  );
}
