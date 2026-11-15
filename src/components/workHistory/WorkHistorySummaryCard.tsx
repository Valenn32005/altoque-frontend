export interface WorkHistorySummaryCardProps {
  readonly monthLabel: string;
  readonly periodDescription: string;
  readonly hiredCount: number;
  readonly completedCount: number;
  readonly onRefresh?: () => void;
}

export function WorkHistorySummaryCard({
  monthLabel,
  periodDescription,
  hiredCount,
  completedCount,
  onRefresh,
}: WorkHistorySummaryCardProps) {
  return (
    <aside className="space-y-4">
      <div className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-muted">
          {monthLabel}
        </span>
        <h3 className="mt-1 font-heading text-lg font-bold text-brand-ink">
          Tu actividad, al día
        </h3>

        <div className="mt-4 space-y-1.5 text-sm">
          <p className="text-brand-ink">
            <span className="font-semibold">{hiredCount}</span> {hiredCount === 1 ? 'trabajo en curso' : 'trabajos en curso'}
          </p>
          <p className="text-brand-ink">
            <span className="font-semibold">{completedCount}</span> {completedCount === 1 ? 'trabajo completado' : 'trabajos completados'}
          </p>
        </div>

        <p className="mt-4 text-xs text-brand-muted">
          {periodDescription}
        </p>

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

      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
        <h4 className="font-heading text-sm font-bold text-brand-ink">
          Cada cobro, en su lugar
        </h4>
        <p className="mt-1 text-xs leading-relaxed text-brand-muted">
          Entrá a la liquidación de un trabajo para ver la visita técnica y el cobro de cierre, si ya se completó.
        </p>
      </div>
    </aside>
  );
}
