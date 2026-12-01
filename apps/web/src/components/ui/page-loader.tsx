export function PageLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-4 border-whatsapp-green/20" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-whatsapp-green animate-spin" />
      </div>
      <p className="text-sm text-whatsapp-gray dark:text-whatsapp-dark-secondary-text">
        {label}
      </p>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-whatsapp-light-gray dark:bg-whatsapp-dark-hover ${className}`}
    />
  );
}

export function PageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="min-h-screen bg-whatsapp-background dark:bg-whatsapp-dark-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Skeleton className="h-8 w-56" />
        <div className="bg-whatsapp-white dark:bg-whatsapp-dark-card rounded-xl border border-whatsapp-border dark:border-whatsapp-dark-border p-4 space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="w-10 h-10 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-1/3" />
                <Skeleton className="h-2.5 w-1/2" />
              </div>
              <Skeleton className="h-4 w-20 hidden sm:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
