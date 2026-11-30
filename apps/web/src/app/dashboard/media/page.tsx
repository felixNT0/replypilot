"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/auth-context";
import { api, resolveFileUrl } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface MediaItem {
  id: string;
  name: string;
  type: "image" | "document" | "audio" | "video";
  size: number;
  url: string;
  createdAt: string;
  usedInMessages: number;
}

export default function MediaPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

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
        fetchMedia(businesses[0].id);
      }
    } catch (error) {
      console.error("Failed to fetch businesses:", error);
      setLoading(false);
    }
  };

  const fetchMedia = async (businessId: string) => {
    try {
      const data = await api.get<MediaItem[]>(`/businesses/${businessId}/media`);
      setMediaItems(data);
    } catch (error) {
      console.error("Failed to fetch media:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!businessId || !selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const mediaItem = await api.upload<MediaItem>(
        `/businesses/${businessId}/media/upload`,
        formData,
      );

      setMediaItems([mediaItem, ...mediaItems]);
      setSelectedFile(null);
      setUploadProgress(100);
      toast.success("Media uploaded");
    } catch (error) {
      console.error("Failed to upload media:", error);
      toast.error("Failed to upload media");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getTypeIcon = (type: MediaItem["type"]) => {
    switch (type) {
      case "image":
        return "🖼️";
      case "video":
        return "🎥";
      case "audio":
        return "🎵";
      case "document":
        return "📄";
      default:
        return "📎";
    }
  };

  const confirmDeleteMedia = async () => {
    if (!businessId || !deleteTarget) return;

    setDeleting(true);
    try {
      await api.delete(`/businesses/${businessId}/media/${deleteTarget.id}`);
      setMediaItems(mediaItems.filter(m => m.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Media deleted");
    } catch (error) {
      console.error("Failed to delete media:", error);
      toast.error("Failed to delete media");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading media...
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
                Media Library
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
            Media Library
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Upload and manage images, documents, audio, and video files
          </p>
        </div>

        {/* Upload Section */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Upload Media
          </h3>
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <Input
                type="file"
                onChange={handleFileSelect}
                accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx"
                className="flex-1"
              />
              <Button
                onClick={handleUpload}
                disabled={!selectedFile || isUploading}
              >
                {isUploading ? "Uploading..." : "Upload"}
              </Button>
            </div>
            {selectedFile && (
              <div className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
              </div>
            )}
            {isUploading && (
              <div className="w-full bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary rounded-full h-2">
                <div
                  className="bg-whatsapp-green h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Media Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {mediaItems.map((item) => (
            <div
              key={item.id}
              className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="h-32 bg-whatsapp-light-gray dark:bg-whatsapp-dark-secondary flex items-center justify-center text-4xl">
                {getTypeIcon(item.type)}
              </div>
              <div className="p-4">
                <h3 className="font-medium text-whatsapp-gray dark:text-whatsapp-dark-text truncate">
                  {item.name}
                </h3>
                <div className="flex items-center justify-between mt-2 text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                  <span>{formatFileSize(item.size)}</span>
                  <span>{item.usedInMessages} uses</span>
                </div>
                <div className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text mt-1">
                  {new Date(item.createdAt).toLocaleDateString()}
                </div>
                <div className="flex gap-2 mt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => window.open(resolveFileUrl(item.url), "_blank")}
                  >
                    Preview
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-red-600 hover:text-red-700"
                    onClick={() => setDeleteTarget(item)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {mediaItems.length === 0 && (
          <div className="text-center py-12 text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            <div className="text-6xl mb-4">📁</div>
            <p>No media files yet. Upload your first file to get started.</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Media"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={confirmDeleteMedia}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
