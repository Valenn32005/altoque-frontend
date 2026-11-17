/**
 * Indicador de la cotización propia del profesional (US-4B, US 9). Reemplaza
 * al botón de envío cuando ya cotizó la solicitud, sin ofrecer acciones de
 * reenvío. US 9: refleja el estado final — aceptado (contratado) o
 * rechazado (el cliente eligió otra cotización).
 */
import type {
  ProfessionalQuotationPreview,
  ProfessionalQuotationStatus,
  QuotationResponse,
} from '../../types/quotation';
import { Link } from 'react-router-dom';
import { chatConversationPath } from '../../constants/routes';
import { formatDistanceBadge, formatEstimatedTime } from '../../utils/solicitudFormat';

/** Campos comunes que el indicador necesita de cualquier cotización. */
export type QuotationSummaryLike = Pick<
  ProfessionalQuotationPreview | QuotationResponse,
  'amount' | 'estimatedMinutes' | 'distanceKm'
>;

export interface QuotationSentIndicatorProps {
  readonly quotation?: QuotationSummaryLike | null;
  /**
   * US 9: estado de la cotización propia. Si falta, se asume el 4B
   * ("enviado") para mantener la compatibilidad con llamadores previos.
   */
  readonly status?: ProfessionalQuotationStatus | null;
  /** US 9: conversación habilitada cuando la cotización fue aceptada. */
  readonly conversationId?: number | null;
}

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
});

export function QuotationSentIndicator({
  quotation = null,
  status = null,
  conversationId = null,
}: QuotationSentIndicatorProps) {
  const statusVariant = status ?? 'SENT';
  // COMPLETED es una cotización aceptada cuyo trabajo ya terminó: se muestra como aceptada.
  const accepted = statusVariant === 'ACCEPTED' || statusVariant === 'COMPLETED';
  const rejected = statusVariant === 'REJECTED';

  const shell = accepted
    ? 'border-brand-green bg-brand-green-tint'
    : rejected
      ? 'border-brand-line bg-brand-ice'
      : 'border-brand-green/30 bg-brand-green-tint';
  const heading = accepted ? 'text-brand-green' : rejected ? 'text-brand-ink' : 'text-brand-green-dark';
  const muted = accepted ? 'text-brand-green/80' : rejected ? 'text-brand-muted' : 'text-brand-green-dark';
  const title = accepted
    ? '¡Tu cotización fue aceptada!'
    : rejected
      ? 'Tu cotización no fue seleccionada'
      : 'Cotización enviado';
  const detail = accepted
    ? 'El cliente confirmó la contratación. Ahora pueden coordinar el trabajo por el chat interno.'
    : rejected
      ? 'El cliente eligió otra cotización para esta solicitud. ¡Te esperamos en otras publicaciones de tu zona!'
      : 'Ya enviaste una cotización a esta solicitud.';

  return (
    <section
      aria-labelledby="quotation-sent-title"
      data-testid={`quotation-sent-indicator${rejected ? '-rejected' : ''}`}
      className={`rounded-card border p-4 ${shell}`}
    >
      <h2
        id="quotation-sent-title"
        data-testid="quotation-sent-title"
        className={`flex items-center gap-2 font-heading text-base font-bold ${heading}`}
      >
        <span aria-hidden="true">{rejected ? '✕' : '✓'}</span>
        {title}
      </h2>
      {quotation !== null ? (
        <dl className={`mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm ${heading}`}>
          <div>
            <dt className={`text-xs font-medium ${muted}`}>Costo</dt>
            <dd className="font-semibold">
              {currencyFormatter.format(quotation.amount)}
            </dd>
          </div>
          <div>
            <dt className={`text-xs font-medium ${muted}`}>
              Tiempo estimado
            </dt>
            <dd className="font-semibold">{formatEstimatedTime(quotation.estimatedMinutes)}</dd>
          </div>
          {quotation.distanceKm !== null &&
            quotation.distanceKm !== undefined && (
              <div>
                <dt className={`text-xs font-medium ${muted}`}>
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
      ) : null}
      <p className={`mt-2 text-sm ${heading}`}>{detail}</p>
      {accepted && conversationId != null && (
        <div className="mt-3 flex justify-end">
          <Link
            to={chatConversationPath(conversationId)}
            data-testid="professional-quotation-chat-button"
            className="inline-flex items-center gap-2 rounded-lg border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green transition-colors hover:bg-brand-ice/70"
          >
            Chat
          </Link>
        </div>
      )}
    </section>
  );
}
