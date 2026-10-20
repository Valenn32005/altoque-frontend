export interface PortfolioCounterProps {
  readonly count: number;
  readonly maxItems?: number;
}

export function PortfolioCounter({ count, maxItems = 5 }: PortfolioCounterProps) {
  const isFull = count >= maxItems;

  return (
    <div
      className="rounded-card border border-brand-line bg-white p-4 shadow-sm"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-brand-muted">
          Fotos cargadas: <span className="font-semibold text-brand-ink">{count}/{maxItems}</span>
        </p>
        {isFull && (
          <p className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
            Límite de {maxItems} fotos alcanzado
          </p>
        )}
      </div>
    </div>
  );
}
