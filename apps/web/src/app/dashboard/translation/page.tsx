"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Translation {
  id: string;
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  timestamp: string;
  conversationId: string;
}

export default function TranslationPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceText, setSourceText] = useState("");
  const [sourceLanguage, setSourceLanguage] = useState("en");
  const [targetLanguage, setTargetLanguage] = useState("es");
  const [isTranslating, setIsTranslating] = useState(false);

  const languages = [
    { code: "en", name: "English" },
    { code: "es", name: "Spanish" },
    { code: "fr", name: "French" },
    { code: "de", name: "German" },
    { code: "it", name: "Italian" },
    { code: "pt", name: "Portuguese" },
    { code: "ru", name: "Russian" },
    { code: "zh", name: "Chinese" },
    { code: "ja", name: "Japanese" },
    { code: "ko", name: "Korean" },
    { code: "ar", name: "Arabic" },
    { code: "hi", name: "Hindi" },
  ];

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }
    fetchTranslations();
  }, [user, router]);

  const fetchTranslations = async () => {
    try {
      // Mock data
      const mockTranslations: Translation[] = [
        {
          id: "1",
          originalText: "Hello, I would like to know more about your services.",
          translatedText: "Hola, me gustaría saber más sobre sus servicios.",
          sourceLanguage: "en",
          targetLanguage: "es",
          timestamp: "2024-01-15T10:30:00Z",
          conversationId: "conv-1",
        },
        {
          id: "2",
          originalText: "¿Cuánto cuesta el envío?",
          translatedText: "How much does shipping cost?",
          sourceLanguage: "es",
          targetLanguage: "en",
          timestamp: "2024-01-15T09:15:00Z",
          conversationId: "conv-2",
        },
        {
          id: "3",
          originalText: "Thank you for your help!",
          translatedText: "Merci pour votre aide!",
          sourceLanguage: "en",
          targetLanguage: "fr",
          timestamp: "2024-01-14T16:20:00Z",
          conversationId: "conv-3",
        },
      ];

      setTranslations(mockTranslations);
    } catch (error) {
      console.error("Failed to fetch translations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;

    setIsTranslating(true);

    try {
      // Simulate translation API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      const mockTranslation = {
        id: Date.now().toString(),
        originalText: sourceText,
        translatedText: `[Translated to ${targetLanguage}]: ${sourceText}`,
        sourceLanguage,
        targetLanguage,
        timestamp: new Date().toISOString(),
        conversationId: "test",
      };

      setTranslations([mockTranslation, ...translations]);
      setSourceText("");
    } catch (error) {
      console.error("Translation failed:", error);
    } finally {
      setIsTranslating(false);
    }
  };

  const getLanguageName = (code: string) => {
    return languages.find(l => l.code === code)?.name || code;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg">
        Loading translations...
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
                Translation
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
            Translation Service
          </h2>
          <p className="mt-2 text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            Translate messages between languages in real-time
          </p>
        </div>

        {/* Translation Tool */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card p-6 rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border mb-6">
          <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text mb-4">
            Translate Message
          </h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Source Language
                </label>
                <select
                  value={sourceLanguage}
                  onChange={(e) => setSourceLanguage(e.target.value)}
                  className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                  Target Language
                </label>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
                Text to Translate
              </label>
              <textarea
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                className="mt-1 block w-full px-4 py-3 border border-whatsapp-border dark:border-whatsapp-dark-border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-whatsapp-green focus:border-transparent dark:bg-whatsapp-dark-input dark:text-whatsapp-dark-text transition-all"
                rows={4}
                placeholder="Enter text to translate..."
              />
            </div>
            <Button onClick={handleTranslate} disabled={!sourceText.trim() || isTranslating}>
              {isTranslating ? "Translating..." : "Translate"}
            </Button>
          </div>
        </div>

        {/* Translation History */}
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-lg shadow-sm border border-whatsapp-border dark:border-whatsapp-dark-border overflow-hidden">
          <div className="p-4 border-b border-whatsapp-border dark:border-whatsapp-dark-border">
            <h3 className="text-lg font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
              Translation History
            </h3>
          </div>
          {translations.length === 0 ? (
            <div className="p-8 text-center text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
              No translations yet. Start translating messages above.
            </div>
          ) : (
            <div className="divide-y divide-whatsapp-border dark:divide-whatsapp-dark-border">
              {translations.map((translation) => (
                <div key={translation.id} className="p-4 hover:bg-whatsapp-light-gray dark:hover:bg-whatsapp-dark-hover transition-colors">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                          {getLanguageName(translation.sourceLanguage)}
                        </span>
                        <span className="text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">→</span>
                        <span className="text-xs bg-whatsapp-green/10 text-whatsapp-green-dark dark:text-whatsapp-green px-2 py-1 rounded-full">
                          {getLanguageName(translation.targetLanguage)}
                        </span>
                      </div>
                      <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-text">
                        {translation.originalText}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-text font-medium">
                        {translation.translatedText}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                    {new Date(translation.timestamp).toLocaleString()}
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
