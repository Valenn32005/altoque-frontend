import type { WorkHistoryStatusFilter } from '../../types/workHistory';

export interface WorkHistoryEmptyStateProps {
  readonly periodLabel: string;
  readonly statusTab: WorkHistoryStatusFilter;
  readonly onResetToCurrentMonth: () => void;
  readonly onChangePeriod: () => void;
}

export function WorkHistoryEmptyState({
  periodLabel,
  statusTab,
  onResetToCurrentMonth,
  onChangePeriod,
}: WorkHistoryEmptyStateProps) {
  const statusText = statusTab === 'HIRED' ? 'en curso' : 'completados';

  return (
    <div
      data-testid="work-history-empty-state"
      className="rounded-2xl border border-brand-line bg-white p-8 text-center shadow-sm"
    >
      <h3 className="font-heading text-xl font-bold text-brand-ink">
        No hay trabajos en este período
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
        No encontramos trabajos {statusText} para el período ({periodLabel}). Probá con otro período o restablecé el mes actual.
      </p>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onResetToCurrentMonth}
          className="w-full rounded-xl bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto"
        >
          Restablecer este mes
        </button>
        <button
          type="button"
          onClick={onChangePeriod}
          className="w-full rounded-xl border border-brand-line bg-white px-5 py-2.5 text-sm font-semibold text-brand-ink transition hover:bg-slate-50 sm:w-auto"
        >
          Cambiar período
        </button>
      </div>
    </div>
  );
}
