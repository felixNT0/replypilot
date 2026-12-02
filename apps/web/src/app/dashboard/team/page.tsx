"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/page-loader";
import { getBusinesses } from "@/lib/business";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "AGENT" | "VIEWER";
  status: "ACTIVE" | "INACTIVE";
  lastActive?: string;
  conversationsHandled: number;
}

interface Invite {
  id: string;
  email: string;
  role: "ADMIN" | "AGENT" | "VIEWER";
  status: "PENDING" | "ACCEPTED" | "EXPIRED";
  createdAt: string;
}

export default function TeamPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [removeMemberTarget, setRemoveMemberTarget] = useState<TeamMember | null>(null);
  const [cancelInviteTarget, setCancelInviteTarget] = useState<Invite | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newInvite, setNewInvite] = useState({
    email: "",
    role: "AGENT" as "ADMIN" | "AGENT" | "VIEWER",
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
      const businesses = await getBusinesses();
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
      const [membersData, invitesData] = await Promise.all([
        api.get<TeamMember[]>(`/businesses/${businessId}/team/members`),
        api.get<Invite[]>(`/businesses/${businessId}/team/invites`),
      ]);
      setMembers(membersData);
      setInvites(invitesData);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!businessId || !newInvite.email) return;

    try {
      const invite = await api.post<Invite>(`/businesses/${businessId}/team/invites`, {
        email: newInvite.email,
        role: newInvite.role,
      });

      setInvites([...invites, invite]);
      setNewInvite({ email: "", role: "AGENT" });
      setIsAdding(false);
      toast.success("Invite sent");
    } catch (error) {
      console.error("Failed to create invite:", error);
      toast.error("Failed to send invite");
    }
  };

  const updateRole = async (memberId: string, newRole: TeamMember["role"]) => {
    if (!businessId) return;

    try {
      const updated = await api.put<TeamMember>(`/businesses/${businessId}/team/members/${memberId}`, {
        role: newRole,
      });

      setMembers(members.map(m => m.id === memberId ? updated : m));
      toast.success("Role updated");
    } catch (error) {
      console.error("Failed to update role:", error);
      toast.error("Failed to update role");
    }
  };

  const confirmRemoveMember = async () => {
    if (!businessId || !removeMemberTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/team/members/${removeMemberTarget.id}`);
      setMembers(members.filter(m => m.id !== removeMemberTarget.id));
      setRemoveMemberTarget(null);
      toast.success("Team member removed");
    } catch (error) {
      console.error("Failed to remove member:", error);
      toast.error("Failed to remove member");
    } finally {
      setDeleting(false);
    }
  };

  const confirmCancelInvite = async () => {
    if (!businessId || !cancelInviteTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/team/invites/${cancelInviteTarget.id}`);
      setInvites(invites.filter(i => i.id !== cancelInviteTarget.id));
      setCancelInviteTarget(null);
      toast.success("Invite cancelled");
    } catch (error) {
      console.error("Failed to cancel invite:", error);
      toast.error("Failed to cancel invite");
    } finally {
      setDeleting(false);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400";
      case "AGENT":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "VIEWER":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "INACTIVE":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-8 w-48 mb-6" /><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border p-4 flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-2.5 w-1/3" /></div></div><div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border p-4 flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-2.5 w-1/3" /></div></div><div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border p-4 flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-2.5 w-1/3" /></div></div><div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border p-4 flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-2.5 w-1/3" /></div></div></div>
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
                Team Management
              </h1>
            </div>
            <div className="flex items-center space-x-4">
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
            Team Management
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Manage team members, roles, and permissions
          </p>
        </div>

        {/* Team Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Total Members</p>
            <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">{members.length}</p>
          </div>
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Active</p>
            <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
              {members.filter(m => m.status === "ACTIVE").length}
            </p>
          </div>
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Pending Invites</p>
            <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
              {invites.filter(i => i.status === "PENDING").length}
            </p>
          </div>
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-4 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border">
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">Conversations Handled</p>
            <p className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
              {members.reduce((sum, m) => sum + m.conversationsHandled, 0)}
            </p>
          </div>
        </div>

        {/* Invite Section */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Invite Team Member
            </h3>
            <Button onClick={() => setIsAdding(!isAdding)}>
              {isAdding ? "Cancel" : "Invite Member"}
            </Button>
          </div>

          {isAdding && (
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    value={newInvite.email}
                    onChange={(e) => setNewInvite({ ...newInvite, email: e.target.value })}
                    placeholder="member@company.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                    Role
                  </label>
                  <select
                    value={newInvite.role}
                    onChange={(e) => setNewInvite({ ...newInvite, role: e.target.value as any })}
                    className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="AGENT">Agent</option>
                    <option value="VIEWER">Viewer</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <Button onClick={handleInvite} className="w-full">
                    Send Invite
                  </Button>
                </div>
              </div>
              <div className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                <strong>Roles:</strong> Admin (full access), Agent (handle conversations), Viewer (read-only)
              </div>
            </div>
          )}
        </div>

        {/* Team Members */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden mb-6">
          <div className="p-4 border-b border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Team Members
            </h3>
          </div>
          <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
            {members.map((member) => (
              <div key={member.id} className="p-4 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-whatsapp-green rounded-full flex items-center justify-center text-white font-medium">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                        {member.name}
                      </h4>
                      <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        {member.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <span className={`px-2 py-1 text-xs rounded-full ${getRoleBadgeColor(member.role)}`}>
                        {member.role}
                      </span>
                      <span className={`ml-2 px-2 py-1 text-xs rounded-full ${getStatusColor(member.status)}`}>
                        {member.status}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        {member.conversationsHandled} conversations
                      </p>
                      {member.lastActive && (
                        <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                          Last active: {new Date(member.lastActive).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <select
                        value={member.role}
                        onChange={(e) => updateRole(member.id, e.target.value as TeamMember["role"])}
                        className="px-2 py-1 text-xs border border-whatsapp-border dark:border-whatsapp-dark-border rounded bg-whatsapp-white dark:bg-whatsapp-dark-input text-whatsapp-gray dark:text-whatsapp-dark-text"
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="AGENT">Agent</option>
                        <option value="VIEWER">Viewer</option>
                      </select>
                      <button
                        onClick={() => setRemoveMemberTarget(member)}
                        className="px-3 py-1 text-xs bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 rounded hover:bg-red-200 dark:hover:bg-red-900/30"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Invites */}
        {invites.length > 0 && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
            <div className="p-4 border-b border-whatsapp-border dark:border-whatsapp-dark-border">
              <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                Pending Invites
              </h3>
            </div>
            <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
              {invites.map((invite) => (
                <div key={invite.id} className="p-4 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-full flex items-center justify-center">
                        <svg className="w-5 h-5 text-whatsapp-gray dark:text-whatsapp-dark-secondary-text" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                          {invite.email}
                        </h4>
                        <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                          Invited {new Date(invite.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${getRoleBadgeColor(invite.role)}`}>
                        {invite.role}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(invite.status)}`}>
                        {invite.status}
                      </span>
                      <button
                        onClick={() => setCancelInviteTarget(invite)}
                        className="px-3 py-1 text-xs bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 rounded hover:bg-red-200 dark:hover:bg-red-900/30"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={removeMemberTarget !== null}
        title="Remove Team Member"
        message={`Are you sure you want to remove ${removeMemberTarget?.name} from the team?`}
        confirmLabel="Remove"
        onConfirm={confirmRemoveMember}
        onCancel={() => setRemoveMemberTarget(null)}
        loading={deleting}
      />
      <ConfirmDialog
        open={cancelInviteTarget !== null}
        title="Cancel Invite"
        message={`Are you sure you want to cancel the invite for ${cancelInviteTarget?.email}?`}
        confirmLabel="Cancel Invite"
        onConfirm={confirmCancelInvite}
        onCancel={() => setCancelInviteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
