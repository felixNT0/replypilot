"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg p-4">
          <div className="max-w-md w-full text-center space-y-8">
            <div className="flex justify-center">
              <div className="w-32 h-32 bg-red-500 rounded-full flex items-center justify-center shadow-xl">
                <svg className="w-20 h-20 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>

            <div className="space-y-4">
              <h1 className="text-6xl font-bold text-red-600 dark:text-red-400">
                Error
              </h1>
              <h2 className="text-2xl font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
                Something went wrong
              </h2>
              <p className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
                A critical error occurred. Please refresh the page or contact support if the problem persists.
              </p>
            </div>

            <div className="flex gap-4 justify-center">
              <Button onClick={reset} variant="outline">
                Try Again
              </Button>
              <Link href="/">
                <Button>Go Home</Button>
              </Link>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
