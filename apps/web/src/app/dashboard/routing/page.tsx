"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface RoutingRule {
  id: string;
  name: string;
  condition: string;
  keywords?: string;
  action: string;
  priority: number;
  isActive: boolean;
  createdAt: string;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  activeConversations: number;
  maxConversations: number;
}

export default function RoutingPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<RoutingRule | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newRule, setNewRule] = useState({
    name: "",
    condition: "keyword",
    keywords: "",
    action: "assign",
    assignTo: "",
    priority: 1,
  });

  const [businessId, setBusinessId] = useState<string | null>(null);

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
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchData = async (bid: string) => {
    try {
      const [rulesData, membersData, conversations] = await Promise.all([
        api.get<RoutingRule[]>(`/businesses/${bid}/routing`),
        api.get<any[]>(`/businesses/${bid}/team/members`),
        api.get<any[]>(`/businesses/${bid}/conversations`),
      ]);

      setRules(rulesData);

      const workload = new Map<string, number>();
      conversations.forEach((c: any) => {
        if (c.assignedToId) {
          workload.set(
            c.assignedToId,
            (workload.get(c.assignedToId) || 0) + 1,
          );
        }
      });

      const mappedMembers: TeamMember[] = membersData.map((m: any) => ({
        id: m.user?.id || m.userId,
        name:
          [m.user?.firstName, m.user?.lastName].filter(Boolean).join(" ") ||
          m.user?.email ||
          "Unknown",
        email: m.user?.email || "",
        role: m.role,
        status: "ACTIVE",
        activeConversations: workload.get(m.user?.id || m.userId) || 0,
        maxConversations: 10,
      }));

      setTeamMembers(mappedMembers);
    } catch (error) {
      console.error("Failed to fetch routing data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRule = async () => {
    if (!newRule.name || !newRule.keywords || !businessId) return;

    try {
      const created = await api.post<RoutingRule>(
        `/businesses/${businessId}/routing`,
        {
          name: newRule.name,
          condition: newRule.condition,
          keywords: newRule.keywords,
          action: newRule.action,
          priority: newRule.priority,
        },
      );
      setRules([created, ...rules]);
      setNewRule({
        name: "",
        condition: "keyword",
        keywords: "",
        action: "assign",
        assignTo: "",
        priority: 1,
      });
      setIsCreating(false);
      toast.success("Routing rule created");
    } catch (error) {
      console.error("Failed to create rule:", error);
      toast.error("Failed to create rule");
    }
  };

  const toggleRuleStatus = async (id: string) => {
    if (!businessId) return;
    const rule = rules.find((r) => r.id === id);
    if (!rule) return;
    try {
      const updated = await api.put<RoutingRule>(
        `/businesses/${businessId}/routing/${id}`,
        { isActive: !rule.isActive },
      );
      setRules(rules.map((r) => (r.id === id ? updated : r)));
      toast.success(updated.isActive ? "Rule enabled" : "Rule disabled");
    } catch (error) {
      console.error("Failed to update rule:", error);
      toast.error("Failed to update rule");
    }
  };

  const confirmDeleteRule = async () => {
    if (!businessId || !deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/routing/${deleteTarget.id}`);
      setRules(rules.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Routing rule deleted");
    } catch (error) {
      console.error("Failed to delete rule:", error);
      toast.error("Failed to delete rule");
    } finally {
      setDeleting(false);
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case "assign_to_admin": return "Assign to Admin";
      case "assign_to_team": return "Assign to Team";
      case "assign_to_support": return "Assign to Support";
      case "assign_to_spanish_team": return "Assign to Spanish Team";
      case "assign": return "Auto-assign";
      default: return action;
    }
  };

  const getConditionLabel = (condition: string) => {
    switch (condition) {
      case "keyword": return "Keyword Match";
      case "language": return "Language";
      case "sentiment": return "Sentiment";
      case "priority": return "Priority";
      default: return condition;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading routing rules...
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
                Smart Routing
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
            Smart Routing
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Automatically assign conversations to the right team members
          </p>
        </div>

        {/* Team Capacity */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Team Capacity
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {teamMembers.map((member) => (
              <div key={member.id} className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                      {member.name}
                    </h4>
                    <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                      {member.role}
                    </p>
                  </div>
                  <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                    {member.status}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mb-1">
                    <span>Active Conversations</span>
                    <span>{member.activeConversations}/{member.maxConversations}</span>
                  </div>
                  <div className="w-full bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-full h-2">
                    <div
                      className="bg-whatsapp-green h-2 rounded-full"
                      style={{ width: `${(member.activeConversations / member.maxConversations) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Routing Rules */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Routing Rules
            </h3>
            <Button onClick={() => setIsCreating(!isCreating)}>
              {isCreating ? "Cancel" : "Add Rule"}
            </Button>
          </div>

          {isCreating && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Rule Name
                  </label>
                  <Input
                    value={newRule.name}
                    onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                    placeholder="e.g., VIP Customer Routing"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Condition Type
                  </label>
                  <select
                    value={newRule.condition}
                    onChange={(e) => setNewRule({ ...newRule, condition: e.target.value })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="keyword">Keyword Match</option>
                    <option value="language">Language</option>
                    <option value="sentiment">Sentiment</option>
                    <option value="priority">Priority</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Keywords (comma-separated)
                </label>
                <Input
                  value={newRule.keywords}
                  onChange={(e) => setNewRule({ ...newRule, keywords: e.target.value })}
                  placeholder="e.g., vip, premium, enterprise"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Action
                  </label>
                  <select
                    value={newRule.action}
                    onChange={(e) => setNewRule({ ...newRule, action: e.target.value })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="assign">Auto-assign</option>
                    <option value="assign_to_admin">Assign to Admin</option>
                    <option value="assign_to_team">Assign to Team</option>
                    <option value="assign_to_support">Assign to Support</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Priority (1 = highest)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    value={newRule.priority}
                    onChange={(e) => setNewRule({ ...newRule, priority: parseInt(e.target.value) || 1 })}
                  />
                </div>
              </div>
              <Button onClick={handleCreateRule}>Create Rule</Button>
            </div>
          )}

          <div className="mt-4 space-y-3">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-4 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                        {rule.name}
                      </h4>
                      <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                        Priority {rule.priority}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        rule.isActive
                          ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
                      }`}>
                        {rule.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text space-y-1">
                      <p><strong>Condition:</strong> {getConditionLabel(rule.condition)}</p>
                      <p><strong>Keywords:</strong> {rule.keywords}</p>
                      <p><strong>Action:</strong> {getActionLabel(rule.action)}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => toggleRuleStatus(rule.id)}
                      className={`px-3 py-1 text-xs rounded ${
                        rule.isActive
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
                          : "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                      }`}
                    >
                      {rule.isActive ? "Disable" : "Enable"}
                    </button>
                    <button
                      onClick={() => setDeleteTarget(rule)}
                      className="px-3 py-1 text-xs bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 rounded hover:bg-red-200 dark:hover:bg-red-900/30"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Routing Stats */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Routing Statistics
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-lg">
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Active Rules</p>
              <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
                {rules.filter(r => r.isActive).length}
              </p>
            </div>
            <div className="p-4 bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-lg">
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Team Members</p>
              <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
                {teamMembers.length}
              </p>
            </div>
            <div className="p-4 bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-lg">
              <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Assigned Conversations</p>
              <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
                {teamMembers.reduce((sum, m) => sum + m.activeConversations, 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Routing Rule"
        message={`Are you sure you want to delete the rule "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteRule}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
