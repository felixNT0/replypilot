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
