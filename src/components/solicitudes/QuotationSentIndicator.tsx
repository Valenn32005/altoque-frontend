/**
 * Indicador "Presupuesto enviado" (US-4B). Reemplaza al botón de envío cuando
 * el profesional ya cotizó la solicitud, sin ofrecer acciones de reenvío.
 */
import type {
  ProfessionalQuotationPreview,
  QuotationResponse,
} from '../../types/quotation';
import { formatDistanceBadge } from '../../utils/solicitudFormat';

/** Campos comunes que el indicador necesita de cualquier cotización. */
export type QuotationSummaryLike = Pick<
  ProfessionalQuotationPreview | QuotationResponse,
  'amount' | 'estimatedMinutes' | 'distanceKm'
>;

export interface QuotationSentIndicatorProps {
  readonly quotation?: QuotationSummaryLike | null;
}

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
});

export function QuotationSentIndicator({
  quotation = null,
}: QuotationSentIndicatorProps) {
  return (
    <section
      aria-labelledby="quotation-sent-title"
      data-testid="quotation-sent-indicator"
      className="rounded-card border border-green-200 bg-green-50 p-4"
    >
      <h2
        id="quotation-sent-title"
        className="flex items-center gap-2 font-heading text-base font-bold text-green-900"
      >
        <span aria-hidden="true">✓</span>
        Presupuesto enviado
      </h2>
      {quotation !== null ? (
        <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-green-900">
          <div>
            <dt className="text-xs font-medium text-green-800">Costo</dt>
            <dd className="font-semibold">
              {currencyFormatter.format(quotation.amount)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-green-800">
              Tiempo estimado
            </dt>
            <dd className="font-semibold">{quotation.estimatedMinutes} min</dd>
          </div>
          {quotation.distanceKm !== null &&
            quotation.distanceKm !== undefined && (
              <div>
                <dt className="text-xs font-medium text-green-800">
                  Distancia
                </dt>
                <dd
                  className="font-semibold"
                  data-testid="quotation-sent-distance"
                >
                  {formatDistanceBadge(quotation.distanceKm)}
                </dd>
              </div>
            )}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-green-900">
          Ya enviaste un presupuesto a esta solicitud.
        </p>
      )}
    </section>
  );
}
