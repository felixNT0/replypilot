import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg p-4">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="flex justify-center">
          <div className="w-32 h-32 bg-whatsapp-green rounded-full flex items-center justify-center shadow-xl">
            <svg
              className="w-20 h-20 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-6xl font-bold text-whatsapp-green-dark dark:text-whatsapp-green">
            404
          </h1>
          <h2 className="text-2xl font-semibold text-whatsapp-gray dark:text-whatsapp-dark-text">
            Page Not Found
          </h2>
          <p className="text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>

        <div className="flex gap-4 justify-center">
          <Link href="/">
            <Button variant="outline">Go Back</Button>
          </Link>
          <Link href="/">
            <Button>Go Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
