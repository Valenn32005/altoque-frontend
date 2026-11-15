import type { WorkHistoryStatus } from '../../types/workHistory';
import { formatCurrency } from '../../utils/paymentFormat';

export interface ServiceSettlementHeroCardProps {
  readonly status: WorkHistoryStatus;
  readonly amount: number;
  readonly isPendingRelease?: boolean;
}

export function ServiceSettlementHeroCard({
  status,
  amount,
  isPendingRelease = false,
}: ServiceSettlementHeroCardProps) {
  const isCompleted = status === 'COMPLETED';
  const headerLabel = isCompleted
    ? 'TOTAL COBRADO POR EL SERVICIO'
    : 'TOTAL COBRADO HASTA EL MOMENTO';

  const statusPill = isPendingRelease
    ? '⏳ Servicio completado · Pago pendiente de liberación'
    : isCompleted
      ? '✓ Servicio completado · Importes cobrados'
      : '• En curso · Aún no hay cobro de cierre';

  return (
    <div
      data-testid="service-settlement-hero-card"
      className="rounded-2xl border border-blue-100 bg-blue-50/50 p-6 sm:p-8 shadow-sm"
    >
      <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">
        {headerLabel}
      </span>

      <div className="mt-3 font-heading text-4xl font-extrabold tracking-tight text-brand-blue sm:text-5xl">
        {formatCurrency(amount)}
      </div>

      <p className="mt-1 text-xs text-brand-muted">
        Pesos argentinos · ARS
      </p>

      <div className="mt-4 flex items-center text-xs font-semibold text-brand-blue">
        <span>{statusPill}</span>
      </div>
    </div>
  );
}
