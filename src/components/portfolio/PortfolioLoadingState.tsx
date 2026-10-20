export interface PortfolioLoadingStateProps {
  readonly className?: string;
}

export function PortfolioLoadingState({ className = '' }: PortfolioLoadingStateProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando portfolio"
      data-testid="portfolio-loading-state"
      className={`space-y-6 ${className}`}
    >
      <span className="sr-only">Cargando portfolio...</span>

      <div className="animate-pulse rounded-card border border-brand-line bg-white p-6 shadow-sm">
        <div className="h-7 w-52 rounded bg-brand-line" />
        <div className="mt-3 h-4 w-80 max-w-full rounded bg-brand-line" />
      </div>

      <div className="animate-pulse rounded-card border border-brand-line bg-white p-4 shadow-sm">
        <div className="h-5 w-36 rounded bg-brand-line" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="animate-pulse overflow-hidden rounded-card border border-brand-line bg-white shadow-sm"
          >
            <div className="aspect-[4/3] w-full bg-brand-line" />
            <div className="space-y-3 p-4">
              <div className="h-5 w-2/3 rounded bg-brand-line" />
              <div className="h-4 w-full rounded bg-brand-line" />
              <div className="h-4 w-4/5 rounded bg-brand-line" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
