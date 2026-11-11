export interface ClientActivityMetricsProps {
  totalRequestsCount: number;
  completedHiringsCount: number;
}

export function ClientActivityMetrics({
  totalRequestsCount,
  completedHiringsCount,
}: ClientActivityMetricsProps) {
  return (
    <section className="space-y-3">
      <h3 className="text-base font-semibold text-brand-ink">Actividad en la plataforma</h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-3.5 rounded-lg border border-brand-line bg-white p-4 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <div>
            <p className="text-2xl font-bold text-brand-ink">{totalRequestsCount}</p>
            <p className="text-xs font-medium text-brand-muted">Solicitudes publicadas</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-lg border border-brand-line bg-white p-4 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-green-tint text-brand-green-dark">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div>
            <p className="text-2xl font-bold text-brand-ink">{completedHiringsCount}</p>
            <p className="text-xs font-medium text-brand-muted">Contrataciones completadas</p>
          </div>
        </div>
      </div>
    </section>
  );
}
