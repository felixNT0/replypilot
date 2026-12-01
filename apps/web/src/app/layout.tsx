import { ThemeProvider } from "@/components/theme-provider";
import { ProgressProvider } from "@/components/progress-provider";
import { ToastProvider } from "@/components/ui/toast";
import { AuthProvider } from "@/context/auth-context";
import { SocketProvider } from "@/context/socket-context";
import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://replypilot.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ReplyPilot — AI-Powered WhatsApp Customer Support",
    template: "%s | ReplyPilot",
  },
  description:
    "ReplyPilot is an AI-powered WhatsApp customer support platform. Automate replies with Gemini AI, manage broadcasts, templates, routing, sentiment analysis, and team inbox — all in one dashboard.",
  keywords: [
    "WhatsApp customer support",
    "AI chatbot",
    "WhatsApp Business API",
    "customer service software",
    "chatbot platform",
    "WhatsApp automation",
    "AI customer support",
    "intercom alternative",
  ],
  authors: [{ name: "ReplyPilot" }],
  creator: "ReplyPilot",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "ReplyPilot",
    title: "ReplyPilot — AI-Powered WhatsApp Customer Support",
    description:
      "Automate WhatsApp customer conversations with AI. Broadcasts, templates, routing, sentiment analysis and team inbox in one platform.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ReplyPilot — AI-Powered WhatsApp Customer Support",
    description:
      "Automate WhatsApp customer conversations with AI. Broadcasts, templates, routing, sentiment analysis and team inbox in one platform.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#25D366" },
    { media: "(prefers-color-scheme: dark)", color: "#0b141a" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ProgressProvider>
          <AuthProvider>
            <ToastProvider>
              <SocketProvider>{children}</SocketProvider>
            </ToastProvider>
          </AuthProvider>
          </ProgressProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
