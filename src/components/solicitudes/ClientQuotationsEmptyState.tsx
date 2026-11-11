import { Hourglass } from 'lucide-react';

export function ClientQuotationsEmptyState() {
  return (
    <div
      data-testid="client-quotations-empty-state"
      className="mt-6 rounded-card border border-brand-line bg-white p-12 text-center shadow-sm"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-ice text-brand-muted">
        <Hourglass className="h-8 w-8 text-brand-muted" aria-hidden="true" />
      </div>

      <h2 className="mt-4 text-base font-bold text-brand-ink md:text-lg">
        Todavía no recibiste cotizaciones
      </h2>

      <p className="mt-1.5 text-sm text-brand-muted">
        Te avisamos apenas un profesional cotice tu solicitud.
      </p>
    </div>
  );
}
