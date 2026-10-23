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
      className={`space-y-4 ${className}`}
    >
      <span className="sr-only">Cargando portfolio...</span>

      <div className="h-32 w-full animate-pulse rounded-[18px] border-2 border-dashed border-brand-line bg-brand-ice/70" />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="animate-pulse rounded-[18px] border border-brand-line bg-white p-3 shadow-sm"
          >
            <div className="aspect-[16/10] w-full rounded-[13px] bg-brand-ice" />
            <div className="mt-3 h-9 w-full rounded-[10px] bg-brand-line/80" />
            <div className="mt-3 flex items-center justify-between">
              <div className="h-4 w-16 rounded bg-brand-line/80" />
              <div className="h-5 w-5 rounded-full bg-brand-line/80" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
