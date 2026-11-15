import type { WorkFinancialSummaryDTO } from '../../types/workHistory';
import { formatCurrency } from '../../utils/paymentFormat';
import { formatWorkDate } from '../../utils/workHistoryDate';

export interface ServiceSettlementBreakdownCardProps {
  readonly summary: WorkFinancialSummaryDTO;
  readonly workDate?: string;
}

export function ServiceSettlementBreakdownCard({
  summary,
  workDate,
}: ServiceSettlementBreakdownCardProps) {
  const isCompleted = summary.status === 'COMPLETED';
  const hasVisitCharge = summary.visitCharge !== null && summary.visitCharge > 0;
  const visitAmount = hasVisitCharge ? summary.visitCharge! : 0;

  const formattedWorkDate = workDate ? formatWorkDate(workDate) : '';

  // Monto al concluir: neto de liquidación + cobro directo (o 0 si no hay)
  const conclusionAmount =
    (summary.settlement?.netAmount ?? 0) + (summary.directChargeAmount ?? 0);

  // Enmienda 3 (2026-11-15): si el pago está retenido o pendiente de liberación
  // no se muestra un $0 sin contexto, sino la leyenda explicativa con la
  // aclaración de acreditación automática.
  const isPendingRelease =
    isCompleted &&
    summary.settlement === null &&
    (summary.paymentStatus === 'RETAINED' ||
      summary.paymentStatus === 'PENDING_RELEASE');

  const isRefunded =
    isCompleted &&
    summary.settlement === null &&
    summary.paymentStatus === 'REFUNDED';

  return (
    <div
      data-testid="service-settlement-breakdown-card"
      className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm"
    >
      <h3 className="font-heading text-lg font-bold text-brand-ink">
        Desglose de la liquidación
      </h3>

      <div className="mt-4 space-y-4">
        {/* Bloque 1: Visita técnica */}
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <span className="text-xs font-semibold text-brand-muted">
            Visita técnica
          </span>
          <div className="mt-1 font-heading text-2xl font-bold text-brand-ink">
            {formatCurrency(visitAmount)}
          </div>
          <p className="mt-1 text-xs text-brand-muted">
            {hasVisitCharge
              ? `Cobrado${formattedWorkDate ? ` · ${formattedWorkDate}` : ''}`
              : 'No aplicó una visita técnica arancelada.'}
          </p>
        </div>

        {/* Bloque 2: Monto cobrado al concluir */}
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <span className="text-xs font-semibold text-brand-muted">
            Monto cobrado al concluir
          </span>

          {isCompleted ? (
            isPendingRelease ? (
              <>
                <div className="mt-1 font-heading text-lg font-bold text-amber-700">
                  Pago pendiente de liberación
                </div>
                <p className="mt-1 text-xs text-brand-muted">
                  Acreditación automática al liberarse el pago.
                </p>
              </>
            ) : isRefunded ? (
              <>
                <div className="mt-1 font-heading text-lg font-bold text-rose-700">
                  Pago reembolsado
                </div>
                <p className="mt-1 text-xs text-brand-muted">
                  El pago asociado a este trabajo fue reembolsado al cliente.
                </p>
              </>
            ) : (
              <>
                <div className="mt-1 font-heading text-2xl font-bold text-brand-ink">
                  {formatCurrency(conclusionAmount)}
                </div>
                <p className="mt-1 text-xs text-brand-muted">
                  {`Cobrado${formattedWorkDate ? ` · ${formattedWorkDate}` : ''}`}
                </p>
              </>
            )
          ) : (
            <>
              <div className="mt-1 font-heading text-lg font-bold text-brand-ink">
                Pendiente de finalización
              </div>
              <p className="mt-1 text-xs text-brand-muted">
                El importe se mostrará cuando se complete el servicio.
              </p>
            </>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs text-brand-muted">
        {isCompleted
          ? isPendingRelease
            ? 'El monto total se actualizará con la acreditación automática una vez liberado el pago.'
            : isRefunded
              ? 'El servicio no registra cobros liquidados debido al reembolso.'
              : 'Total cobrado = visita técnica + cobro al concluir.'
          : 'El total actual incluye únicamente cobros ya realizados.'}
      </p>
    </div>
  );
}
