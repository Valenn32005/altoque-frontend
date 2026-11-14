import { MAX_PORTFOLIO_WORKS } from '../../utils/portfolioValidation';

export interface PortfolioCounterProps {
  readonly worksCount: number;
  readonly photosCount: number;
  readonly maxWorks?: number;
}

export function PortfolioCounter({
  worksCount,
  photosCount,
  maxWorks = MAX_PORTFOLIO_WORKS,
}: PortfolioCounterProps) {
  const isFull = worksCount >= maxWorks;

  return (
    <div
      className="rounded-card border border-brand-line bg-white p-4 shadow-sm"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <p className="text-sm font-medium text-brand-muted">
            Trabajos cargados:{' '}
            <span className="font-semibold text-brand-ink">
              {worksCount}/{maxWorks}
            </span>
          </p>
          <p className="text-sm font-medium text-brand-muted">
            Fotos cargadas: <span className="font-semibold text-brand-ink">{photosCount}</span>
          </p>
        </div>
        {isFull && (
          <p className="rounded-full bg-brand-warning-tint px-3 py-1 text-sm font-semibold text-brand-warning-ink">
            Límite de {maxWorks} trabajos alcanzado
          </p>
        )}
      </div>
    </div>
  );
}
