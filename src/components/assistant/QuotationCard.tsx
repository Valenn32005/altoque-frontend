import { Star, ShieldCheck, ShieldAlert, ArrowRight } from 'lucide-react';
import { type QuotationCardItem } from '../../types/assistantChat';
import { formatCurrency } from '../../utils/paymentFormat';

export interface QuotationCardProps {
  readonly quotation: QuotationCardItem;
  readonly onSelectQuotation?: (quotationId: number) => void;
  readonly onAcceptQuotation?: (quotationId: number) => void;
}

/**
 * US-39: muestra el plazo en la unidad más natural para el cliente. Se prioriza
 * `estimatedMinutes` (dato exacto); `estimatedDays` queda como respaldo.
 */
function formatEstimatedTime(quotation: QuotationCardItem): string {
  const minutes = quotation.estimatedMinutes;
  if (typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0) {
    if (minutes >= 1440) {
      const days = Math.round(minutes / 1440);
      return `${days} ${days === 1 ? 'día' : 'días'}`;
    }
    if (minutes >= 60) {
      const hours = Math.round(minutes / 60);
      return `${hours} hs`;
    }
    return `${minutes} min`;
  }

  const days = quotation.estimatedDays;
  return `${days} ${days === 1 ? 'día' : 'días'}`;
}

export function QuotationCard({
  quotation,
  onSelectQuotation,
  onAcceptQuotation,
}: QuotationCardProps) {
  const {
    quotationId,
    professionalName,
    amount,
    rating,
    hasDocumentation,
  } = quotation;

  // En modo mock las cotizaciones son ficticias (IDs que no existen en el
  // backend), así que las acciones de navegación/contratación se ocultan.
  const isMockMode = import.meta.env.VITE_ENABLE_MOCK_API === 'true';
  const showActions =
    !isMockMode && Boolean(onSelectQuotation || onAcceptQuotation);

  return (
    <div
      data-testid={`assistant-quotation-card-${quotationId}`}
      className="mt-2.5 w-full rounded-xl border border-brand-line bg-white p-3.5 shadow-sm transition hover:shadow"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="font-heading text-sm font-semibold text-brand-ink">
            {professionalName}
          </h4>
          <div className="mt-1 flex items-center gap-2 text-xs text-brand-muted">
            <span className="flex items-center gap-1 font-medium text-amber-500">
              <Star className="h-3.5 w-3.5 fill-current" />
              {rating !== null ? rating.toFixed(1) : 'Sin reseñas'}
            </span>
            <span>•</span>
            <span>{formatEstimatedTime(quotation)}</span>
          </div>
        </div>

        <div className="text-right">
          <span className="font-heading text-sm font-bold text-brand-ink">
            {formatCurrency(amount)}
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        {hasDocumentation ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="h-3 w-3 text-emerald-600" />
            Documentación verificada
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-brand-muted">
            <ShieldAlert className="h-3 w-3 text-slate-400" />
            Sin documentación
          </span>
        )}
      </div>

      {showActions && (
        <div className="mt-3 flex flex-col gap-1.5 pt-2 border-t border-brand-line/60">
          {onSelectQuotation && (
            <button
              type="button"
              onClick={() => onSelectQuotation(quotationId)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-900 active:scale-[0.98]"
            >
              <span>Ver detalle de la cotización</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}

          {onAcceptQuotation && (
            <button
              type="button"
              onClick={() => onAcceptQuotation(quotationId)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-green-dark px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-[0.98]"
            >
              <span>Aceptar propuesta</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
