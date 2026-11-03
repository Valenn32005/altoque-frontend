/**
 * Tarjeta de un presupuesto recibido por el Cliente (US 19C, US 9).
 *
 * <p>Muestra la distancia congelada al momento del envío como badge
 * (`A 2,4 km`). Si el backend no pudo calcularla, cae en un texto explícito y
 * nunca renderiza coordenadas ni un valor engañoso como `A 0 km`.</p>
 *
 * <p>US 9: badges diferenciados por estado y botón "Aceptar cotización"
 * cuando la operación está disponible (prop `onAccept`); el modal de
 * confirmación lo maneja la página.</p>
 */
import { Check, Lock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { QuotationSummary, QuotationStatus } from '../../types/quotation';
import { chatConversationPath } from '../../constants/routes';
import {
  DISTANCE_FALLBACK,
  formatDistanceBadge,
  formatSolicitudDate,
} from '../../utils/solicitudFormat';
import { toMediaSrc } from '../../utils/mediaUrl';

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
});

const STATUS_LABELS: Record<QuotationStatus, string> = {
  SENT: 'Recibido',
  ACCEPTED: 'Aceptado',
  REJECTED: 'Rechazado',
  CANCELLED: 'Cancelado',
};

/** Estilos por estado (US 9): aceptado verde, rechazado rojo, resto neutro. */
const STATUS_BADGE_STYLES: Record<QuotationStatus, string> = {
  SENT: 'bg-brand-green-tint text-brand-green',
  ACCEPTED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-slate-200 text-slate-600',
};

export interface ClientQuotationCardProps {
  readonly quotation: QuotationSummary;
  /**
   * US 9: dispara la confirmación de contratación. Si está ausente no se
   * ofrece el botón (la página decide por estado de solicitud y cotización).
   */
  readonly onAccept?: (quotation: QuotationSummary) => void;
  /** Indica que una aceptación está en curso (bloquea el botón). */
  readonly isAccepting?: boolean;
}

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return 'PR';
  }

  return trimmed
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function ClientQuotationCard({
  quotation,
  onAccept,
  isAccepting = false,
}: ClientQuotationCardProps) {
  const hasDistance =
    quotation.distanceKm !== null &&
    Number.isFinite(quotation.distanceKm) &&
    quotation.distanceKm >= 0;
  const canAccept =
    onAccept !== undefined && quotation.status === 'SENT' && !isAccepting;

  return (
    <article
      data-testid="client-quotation-card"
      className={
        quotation.status === 'ACCEPTED'
          ? 'rounded-card border-2 border-brand-green bg-white p-5 shadow-sm'
          : quotation.status === 'REJECTED'
            ? 'rounded-card border border-brand-line bg-white p-5 shadow-sm opacity-70'
            : 'rounded-card border border-brand-line bg-white p-5 shadow-sm'
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {quotation.professionalImageUrl ? (
            <img
              src={toMediaSrc(quotation.professionalImageUrl)}
              alt=""
              className="h-11 w-11 flex-shrink-0 rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-brand-blue text-xs font-bold text-white"
            >
              {getInitials(quotation.professionalName)}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-slate-900">
              <Link
                to={`/profesionales/${quotation.professionalId}`}
                className="hover:text-brand-blue hover:underline"
              >
                {quotation.professionalName}
              </Link>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Presupuesto del {formatSolicitudDate(quotation.createdAt)}
            </p>
          </div>
        </div>

        <span
          data-testid={`quotation-status-${quotation.status.toLowerCase()}`}
          aria-label={`Estado: ${STATUS_LABELS[quotation.status]}`}
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[quotation.status]}`}
        >
          {quotation.status === 'ACCEPTED' && (
            <Check className="mr-1 inline h-3 w-3" aria-hidden="true" />
          )}
          {STATUS_LABELS[quotation.status]}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <p className="text-lg font-bold text-slate-900">
          {currencyFormatter.format(quotation.amount)}
        </p>
        <p className="text-sm text-slate-600">
          Tiempo estimado: {quotation.estimatedMinutes} min
        </p>
        {hasDistance ? (
          <span
            data-testid="quotation-distance-badge"
            className="inline-flex items-center gap-1 rounded-full bg-brand-ice px-2.5 py-0.5 text-xs font-semibold text-brand-blue"
          >
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {formatDistanceBadge(quotation.distanceKm)}
          </span>
        ) : (
          <span
            data-testid="quotation-distance-fallback"
            className="text-xs font-medium text-slate-500"
          >
            {DISTANCE_FALLBACK}
          </span>
        )}
      </div>

      {quotation.note ? (
        <p className="mt-3 whitespace-pre-line text-sm text-slate-600">
          {quotation.note}
        </p>
      ) : null}

      {quotation.status === 'SENT' && (
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled
            data-testid="client-quotation-chat-locked"
            title="El chat se habilita cuando aceptes la cotización"
            className="inline-flex items-center gap-2 rounded-md border border-brand-line bg-white px-4 py-2 text-sm font-semibold text-brand-muted opacity-70"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            Chat
          </button>
          {canAccept && (
            <button
              type="button"
              data-testid="accept-quotation-button"
              className="inline-flex items-center gap-2 rounded-md bg-brand-green px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isAccepting}
              onClick={() => onAccept?.(quotation)}
            >
              {isAccepting ? 'Confirmando...' : 'Aceptar cotización'}
            </button>
          )}
        </div>
      )}

      {quotation.status === 'ACCEPTED' && quotation.conversationId != null && (
        <div className="mt-4 flex justify-end">
          <Link
            to={chatConversationPath(quotation.conversationId)}
            data-testid="client-quotation-chat-button"
            className="inline-flex items-center gap-2 rounded-md border border-brand-green bg-white px-4 py-2 text-sm font-semibold text-brand-green transition-colors hover:bg-brand-green-tint"
          >
            Chat
          </Link>
        </div>
      )}
    </article>
  );
}
