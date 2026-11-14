export interface ProfileSkeletonProps {
  className?: string;
}

export function ProfileSkeleton({ className = '' }: ProfileSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Cargando perfil del profesional"
      data-testid="profile-skeleton"
      className={`space-y-6 ${className}`}
    >
      <span className="sr-only">Cargando perfil del profesional...</span>

      <div className="animate-pulse rounded-card border border-brand-line bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row">
          <div className="h-24 w-24 flex-none rounded-full bg-brand-line" />
          <div className="flex-1 space-y-3">
            <div className="h-7 w-2/3 rounded bg-brand-line" />
            <div className="flex gap-2">
              <div className="h-6 w-28 rounded-full bg-brand-line" />
              <div className="h-6 w-24 rounded-full bg-brand-line" />
            </div>
            <div className="h-4 w-40 rounded bg-brand-line" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="animate-pulse rounded-card border border-brand-line bg-white p-6 shadow-sm">
          <div className="h-5 w-32 rounded bg-brand-line" />
          <div className="mt-5 space-y-3">
            <div className="h-10 w-full rounded-card bg-brand-line" />
            <div className="h-10 w-full rounded-card bg-brand-line" />
          </div>
        </div>

        <div className="animate-pulse rounded-card border border-brand-line bg-white p-6 shadow-sm">
          <div className="h-5 w-28 rounded bg-brand-line" />
          <div className="mt-5 h-12 w-24 rounded bg-brand-line" />
          <div className="mt-3 h-5 w-36 rounded bg-brand-line" />
        </div>

        <div className="animate-pulse rounded-card border border-brand-line bg-white p-6 shadow-sm">
          <div className="h-5 w-40 rounded bg-brand-line" />
          <div className="mt-5 space-y-3">
            <div className="h-16 w-full rounded-card bg-brand-line" />
            <div className="h-16 w-full rounded-card bg-brand-line" />
          </div>
        </div>
      </div>

      <div className="animate-pulse rounded-card border border-brand-line bg-white p-6 shadow-sm">
        <div className="h-5 w-36 rounded bg-brand-line" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="aspect-[4/3] rounded-card bg-brand-line" />
          <div className="aspect-[4/3] rounded-card bg-brand-line" />
          <div className="aspect-[4/3] rounded-card bg-brand-line" />
        </div>
      </div>
    </div>
  );
}
