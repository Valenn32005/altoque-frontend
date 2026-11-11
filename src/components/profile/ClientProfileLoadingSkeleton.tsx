export function ClientProfileLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Cargando perfil del cliente..."
      className="mx-auto max-w-4xl space-y-6 rounded-xl border border-brand-line bg-white p-6 shadow-sm animate-pulse sm:p-8"
    >
      <div className="flex items-center gap-2 text-sm text-brand-blue">
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
        <span className="font-medium">Cargando perfil del cliente...</span>
      </div>

      {/* Header skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <div className="h-20 w-20 rounded-full bg-brand-line sm:h-24 sm:w-24" />
        <div className="flex-1 space-y-2.5">
          <div className="h-7 w-48 rounded-md bg-brand-line" />
          <div className="h-4 w-32 rounded-md bg-brand-ice" />
          <div className="h-4 w-40 rounded-md bg-brand-ice" />
        </div>
      </div>

      {/* Rating summary skeleton */}
      <div className="h-16 rounded-lg bg-brand-ice" />

      {/* Metrics skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="h-20 rounded-lg bg-brand-ice" />
        <div className="h-20 rounded-lg bg-brand-ice" />
      </div>

      {/* Reviews skeleton */}
      <div className="space-y-3 pt-2">
        <div className="h-5 w-48 rounded bg-brand-line" />
        <div className="space-y-2">
          <div className="h-24 rounded-lg bg-brand-ice" />
          <div className="h-24 rounded-lg bg-brand-ice" />
        </div>
      </div>
    </div>
  );
}
