"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface ContactTag {
  id: string;
  name: string;
  color: string;
  description?: string;
}

interface ContactGroup {
  id: string;
  name: string;
  description?: string;
  contactCount: number;
}

export default function SegmentationPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [tags, setTags] = useState<ContactTag[]>([]);
  const [groups, setGroups] = useState<ContactGroup[]>([]);
  const [deleteTagTarget, setDeleteTagTarget] = useState<ContactTag | null>(null);
  const [deleteGroupTarget, setDeleteGroupTarget] = useState<ContactGroup | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<"tags" | "groups">("tags");
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newTag, setNewTag] = useState({
    name: "",
    color: "#25D366",
    description: "",
  });
  const [newGroup, setNewGroup] = useState({
    name: "",
    description: "",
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
      const [tagsData, groupsData] = await Promise.all([
        api.get<ContactTag[]>(`/businesses/${businessId}/segmentation/tags`),
        api.get<ContactGroup[]>(`/businesses/${businessId}/segmentation/groups`),
      ]);
      setTags(tagsData);
      setGroups(groupsData);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTag = async () => {
    if (!businessId || !newTag.name) return;

    try {
      const tag = await api.post<ContactTag>(`/businesses/${businessId}/segmentation/tags`, {
        name: newTag.name,
        color: newTag.color,
        description: newTag.description,
      });

      setTags([...tags, tag]);
      setNewTag({ name: "", color: "#25D366", description: "" });
      setIsAdding(false);
      toast.success("Tag added");
    } catch (error) {
      console.error("Failed to add tag:", error);
      toast.error("Failed to add tag");
    }
  };

  const handleAddGroup = async () => {
    if (!businessId || !newGroup.name) return;

    try {
      const group = await api.post<ContactGroup>(`/businesses/${businessId}/segmentation/groups`, {
        name: newGroup.name,
        description: newGroup.description,
      });

      setGroups([...groups, group]);
      setNewGroup({ name: "", description: "" });
      setIsAdding(false);
      toast.success("Group added");
    } catch (error) {
      console.error("Failed to add group:", error);
      toast.error("Failed to add group");
    }
  };

  const confirmDeleteTag = async () => {
    if (!businessId || !deleteTagTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/segmentation/tags/${deleteTagTarget.id}`);
      setTags(tags.filter(t => t.id !== deleteTagTarget.id));
      setDeleteTagTarget(null);
      toast.success("Tag deleted");
    } catch (error) {
      console.error("Failed to delete tag:", error);
      toast.error("Failed to delete tag");
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteGroup = async () => {
    if (!businessId || !deleteGroupTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/segmentation/groups/${deleteGroupTarget.id}`);
      setGroups(groups.filter(g => g.id !== deleteGroupTarget.id));
      setDeleteGroupTarget(null);
      toast.success("Group deleted");
    } catch (error) {
      console.error("Failed to delete group:", error);
      toast.error("Failed to delete group");
    } finally {
      setDeleting(false);
    }
  };

  const colors = [
    "#25D366", "#FFD700", "#4CAF50", "#2196F3", "#E91E63",
    "#9C27B0", "#FF9800", "#795548", "#607D8B", "#F44336"
  ];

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
                Contact Segmentation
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
            onClick={() => setActiveTab("tags")}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "tags"
                ? "bg-whatsapp-green text-white"
                : "text-whatsapp-gray dark:text-whatsapp-dark-text hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-secondary"
            }`}
          >
            Tags ({tags.length})
          </button>
          <button
            onClick={() => setActiveTab("groups")}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === "groups"
                ? "bg-whatsapp-green text-white"
                : "text-whatsapp-gray dark:text-whatsapp-dark-text hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-secondary"
            }`}
          >
            Groups ({groups.length})
          </button>
        </div>

        <div className="mb-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
              {activeTab === "tags" ? "Contact Tags" : "Contact Groups"}
            </h2>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              {activeTab === "tags"
                ? "Organize contacts with customizable tags"
                : "Create groups to segment your audience"}
            </p>
          </div>
          <Button onClick={() => setIsAdding(!isAdding)}>
            {isAdding ? "Cancel" : "Add New"}
          </Button>
        </div>

        {isAdding && activeTab === "tags" && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Add New Tag
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Tag Name
                  </label>
                  <Input
                    value={newTag.name}
                    onChange={(e) => setNewTag({ ...newTag, name: e.target.value })}
                    placeholder="e.g., VIP, Lead, Customer"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Color
                  </label>
                  <div className="flex space-x-2">
                    {colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => setNewTag({ ...newTag, color })}
                        className={`w-8 h-8 rounded-full border-2 ${
                          newTag.color === color ? "border-whatsapp-green" : "border-transparent"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Description (optional)
                </label>
                <Input
                  value={newTag.description}
                  onChange={(e) => setNewTag({ ...newTag, description: e.target.value })}
                  placeholder="Describe what this tag represents"
                />
              </div>
              <Button onClick={handleAddTag}>Add Tag</Button>
            </div>
          </div>
        )}

        {isAdding && activeTab === "groups" && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Add New Group
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Group Name
                </label>
                <Input
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                  placeholder="e.g., New Customers, High Spenders"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
                  className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  rows={3}
                  placeholder="Describe the criteria for this group"
                />
              </div>
              <Button onClick={handleAddGroup}>Add Group</Button>
            </div>
          </div>
        )}

        {activeTab === "tags" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tags.map((tag) => (
              <div
                key={tag.id}
                className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: tag.color }}
                    />
                    <h3 className="font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                      {tag.name}
                    </h3>
                  </div>
                  <button
                    onClick={() => setDeleteTagTarget(tag)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    Delete
                  </button>
                </div>
                {tag.description && (
                  <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    {tag.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === "groups" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((group) => (
              <div
                key={group.id}
                className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                    {group.name}
                  </h3>
                  <button
                    onClick={() => setDeleteGroupTarget(group)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    Delete
                  </button>
                </div>
                {group.description && (
                  <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-3">
                    {group.description}
                  </p>
                )}
                <div className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  {group.contactCount} contacts
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteTagTarget !== null}
        title="Delete Tag"
        message={`Are you sure you want to delete the tag "${deleteTagTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteTag}
        onCancel={() => setDeleteTagTarget(null)}
        loading={deleting}
      />
      <ConfirmDialog
        open={deleteGroupTarget !== null}
        title="Delete Group"
        message={`Are you sure you want to delete the group "${deleteGroupTarget?.name}"? This will remove the grouping for its contacts.`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteGroup}
        onCancel={() => setDeleteGroupTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
