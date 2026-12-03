"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/page-loader";
import { getBusinesses } from "@/lib/business";

interface Contact {
  id: string;
  name?: string;
  whatsappNumber: string;
  email?: string;
  phone?: string;
  createdAt: string;
}

export default function ContactsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [newContact, setNewContact] = useState({
    name: "",
    whatsappNumber: "",
    email: "",
    phone: "",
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
      interface Business {
        id: string;
        name: string;
      }
      const businesses = await getBusinesses<Business>();
      if (businesses.length > 0) {
        setBusinessId(businesses[0].id);
        fetchContacts(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchContacts = async (bid: string, query?: string) => {
    try {
      const endpoint = query
        ? `/businesses/${bid}/contacts?q=${query}`
        : `/businesses/${bid}/contacts`;
      const data = await api.get<Contact[]>(endpoint);
      setContacts(data);
    } catch (error) {
      console.error("Failed to fetch contacts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (businessId) {
      fetchContacts(businessId, searchQuery);
    }
  };

  const handleAddContact = async () => {
    if (!businessId || !newContact.whatsappNumber) return;

    try {
      await api.post(`/businesses/${businessId}/contacts`, newContact);
      setNewContact({ name: "", whatsappNumber: "", email: "", phone: "" });
      setIsAdding(false);
      fetchContacts(businessId);
      toast.success("Contact added");
    } catch (error) {
      console.error("Failed to add contact:", error);
      toast.error("Failed to add contact");
    }
  };

  const handleCsvImport = async (file: File) => {
    if (!businessId) return;
    try {
      const csv = await file.text();
      const res = await api.post<{ imported: number; skipped: number; errors: string[] }>(
        `/businesses/${businessId}/contacts/import`,
        { csv },
      );
      toast.success(`Imported ${res.imported} contacts${res.skipped ? `, ${res.skipped} skipped` : ""}`);
      fetchContacts(businessId);
    } catch (err: any) {
      toast.error(err.message || "Import failed");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-8 w-40 mb-6" />
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border p-4 space-y-3">
            <div className="flex gap-3">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 w-32" />
            </div>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-2">
                <Skeleton className="w-10 h-10 rounded-full" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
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
                Contacts
              </h1>
            </div>
            <div className="flex items-center space-x-4">
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Manage Contacts
            </h2>
            <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              {contacts.length} contacts
            </p>
          </div>
          <div className="flex gap-2">
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleCsvImport(f);
                  e.target.value = "";
                }}
              />
              <Button variant="outline" type="button">Import CSV</Button>
            </label>
            <Button onClick={() => setIsAdding(!isAdding)}>
              {isAdding ? "Cancel" : "Add Contact"}
            </Button>
          </div>
        </div>

        {isAdding && (
          <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
              Add New Contact
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Name
                </label>
                <Input
                  value={newContact.name}
                  onChange={(e) =>
                    setNewContact({ ...newContact, name: e.target.value })
                  }
                  placeholder="Contact name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  WhatsApp Number *
                </label>
                <Input
                  value={newContact.whatsappNumber}
                  onChange={(e) =>
                    setNewContact({
                      ...newContact,
                      whatsappNumber: e.target.value,
                    })
                  }
                  placeholder="+1234567890"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  value={newContact.email}
                  onChange={(e) =>
                    setNewContact({ ...newContact, email: e.target.value })
                  }
                  placeholder="email@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Phone
                </label>
                <Input
                  value={newContact.phone}
                  onChange={(e) =>
                    setNewContact({ ...newContact, phone: e.target.value })
                  }
                  placeholder="Phone number"
                />
              </div>
            </div>
            <div className="mt-4">
              <Button onClick={handleAddContact}>Add Contact</Button>
            </div>
          </div>
        )}

        <div className="mb-6">
          <div className="flex gap-2">
            <Input
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} variant="outline">
              Search
            </Button>
          </div>
        </div>

        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          {contacts.length === 0 ? (
            <div className="p-8 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              No contacts found. Add your first contact to get started.
            </div>
          ) : (
            <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="p-4 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text">
                        {contact.name || "Unnamed Contact"}
                      </h3>
                      <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                        {contact.whatsappNumber}
                      </p>
                      {contact.email && (
                        <p className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                          {contact.email}
                        </p>
                      )}
                    </div>
                    <div className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                      Added{" "}
                      {new Date(contact.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
