export interface ClientWorkHistorySummaryCardProps {
  readonly monthLabel: string;
  readonly periodDescription: string;
  readonly completedCount: number;
  readonly onRefresh?: () => void;
}

/**
 * Resumen lateral del historial de trabajos del cliente (espejo liviano de
 * WorkHistorySummaryCard, adaptado a la lista única de completados).
 */
export function ClientWorkHistorySummaryCard({
  monthLabel,
  periodDescription,
  completedCount,
  onRefresh,
}: ClientWorkHistorySummaryCardProps) {
  return (
    <aside className="space-y-4">
      <div className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
          {monthLabel}
        </span>
        <h3 className="mt-1 font-heading text-lg font-bold text-brand-ink">
          Tu historial, al día
        </h3>

        <div className="mt-4 space-y-1.5 text-sm">
          <p className="text-brand-ink">
            <span className="font-semibold">{completedCount}</span>{' '}
            {completedCount === 1 ? 'trabajo completado' : 'trabajos completados'}
          </p>
        </div>

        <p className="mt-4 text-xs text-brand-muted">{periodDescription}</p>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-brand-line bg-white py-2 text-xs font-semibold text-brand-ink transition hover:bg-slate-50"
          >
            Actualizar historial
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-green-100 bg-brand-green-tint/40 p-5">
        <h4 className="font-heading text-sm font-bold text-brand-ink">
          El pago, a un clic
        </h4>
        <p className="mt-1 text-xs leading-relaxed text-brand-muted">
          Entrá al detalle de un pago para ver el comprobante y el estado del trabajo finalizado.
        </p>
      </div>
    </aside>
  );
}
