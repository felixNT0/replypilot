"use client";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
      setTimeout(() => router.push("/login"), 2000);
    } catch (err: any) {
      setError(err.message || "Reset failed. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <p className="text-sm text-red-600 text-center">
        Invalid reset link. <Link href="/forgot-password" className="text-whatsapp-green underline">Request a new one</Link>
      </p>
    );
  }

  if (done) {
    return (
      <p className="text-sm text-whatsapp-green text-center font-medium">
        Password reset! Redirecting to sign in...
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-950/30 dark:text-red-400 rounded-lg">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
          New password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-2 rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-white dark:bg-whatsapp-dark-secondary text-whatsapp-gray dark:text-whatsapp-dark-text focus:outline-none focus:ring-2 focus:ring-whatsapp-green"
        />
      </div>
      <div>
        <label htmlFor="confirm" className="block text-sm font-medium text-whatsapp-gray dark:text-whatsapp-dark-text mb-1">
          Confirm password
        </label>
        <input
          id="confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full px-4 py-2 rounded-lg border border-whatsapp-border dark:border-whatsapp-dark-border bg-whatsapp-white dark:bg-whatsapp-dark-secondary text-whatsapp-gray dark:text-whatsapp-dark-text focus:outline-none focus:ring-2 focus:ring-whatsapp-green"
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Resetting..." : "Reset password"}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-whatsapp-background dark:bg-whatsapp-dark-bg p-4">
      <div className="max-w-md w-full space-y-8 p-8 bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-xl shadow-lg border border-whatsapp-border dark:border-whatsapp-dark-border">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-whatsapp-gray dark:text-whatsapp-dark-text">
            Choose a new password
          </h2>
        </div>
        <Suspense fallback={<PageLoaderSimple />}>
          <ResetPasswordForm />
        </Suspense>
        <div className="text-center">
          <Link
            href="/login"
            className="text-sm text-whatsapp-green-dark hover:text-whatsapp-green dark:text-whatsapp-green font-medium transition-colors"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

function PageLoaderSimple() {
  return <div className="h-24 animate-pulse rounded-lg bg-whatsapp-light-gray dark:bg-whatsapp-dark-hover" />;
}
