"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface MediaItem {
  id: string;
  name: string;
  type: "image" | "document" | "audio" | "video";
  size: number;
  url: string;
  uploadedAt: string;
  usedInMessages: number;
}

export default function MediaPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchMedia();
  }, [user, router]);

  const fetchMedia = async () => {
    try {
      // Mock data
      const mockMedia: MediaItem[] = [
        {
          id: "1",
          name: "product-catalog.pdf",
          type: "document",
          size: 2457600,
          url: "#",
          uploadedAt: "2024-01-15T10:00:00Z",
          usedInMessages: 23,
        },
        {
          id: "2",
          name: "welcome-video.mp4",
          type: "video",
          size: 15728640,
          url: "#",
          uploadedAt: "2024-01-14T14:30:00Z",
          usedInMessages: 45,
        },
        {
          id: "3",
          name: "company-logo.png",
          type: "image",
          size: 512000,
          url: "#",
          uploadedAt: "2024-01-13T09:15:00Z",
          usedInMessages: 67,
        },
        {
          id: "4",
          name: "support-audio.mp3",
          type: "audio",
          size: 2048000,
          url: "#",
          uploadedAt: "2024-01-12T16:45:00Z",
          usedInMessages: 12,
        },
      ];

      setMediaItems(mockMedia);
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
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 200);

    setTimeout(() => {
      const mediaItem: MediaItem = {
        id: Date.now().toString(),
        name: selectedFile.name,
        type: getFileType(selectedFile.type),
        size: selectedFile.size,
        url: "#",
        uploadedAt: new Date().toISOString(),
        usedInMessages: 0,
      };

      setMediaItems([mediaItem, ...mediaItems]);
      setSelectedFile(null);
      setIsUploading(false);
      setUploadProgress(0);
    }, 2000);
  };

  const getFileType = (mimeType: string): MediaItem["type"] => {
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType.startsWith("audio/")) return "audio";
    return "document";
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

  const deleteMedia = (id: string) => {
    setMediaItems(mediaItems.filter(m => m.id !== id));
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
                  {new Date(item.uploadedAt).toLocaleDateString()}
                </div>
                <div className="flex gap-2 mt-3">
                  <Button variant="outline" size="sm" className="flex-1">
                    Preview
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-red-600 hover:text-red-700"
                    onClick={() => deleteMedia(item.id)}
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
    </div>
  );
}
