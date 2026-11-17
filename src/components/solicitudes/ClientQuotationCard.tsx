/**
 * Tarjeta de una cotización recibida por el Cliente (US 19C, US 9, US 08).
 *
 * <p>Muestra la cotización con formato de la referencia visual 8.0:
 * avatar, nombre, reputación con estrellas y trabajos, precio destacado, plazo,
 * mensaje explicativo y botones "Ver perfil completo" y "Contratar" (US 13: abre el paso de pago).</p>
 */
import { Check, Lock, MapPin, Star, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { QuotationSummary, QuotationStatus } from '../../types/quotation';
import { chatConversationPath } from '../../constants/routes';
import {
  DISTANCE_FALLBACK,
  formatDistanceBadge,
  formatSolicitudDate,
} from '../../utils/solicitudFormat';
import { toMediaSrc } from '../../utils/mediaUrl';
import { ProfessionalPhoto } from '../plans/ProfessionalPhoto';

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const STATUS_LABELS: Record<QuotationStatus, string> = {
  SENT: 'Recibido',
  ACCEPTED: 'Aceptado',
  REJECTED: 'Rechazado',
  CANCELLED: 'Cancelado',
};

const STATUS_BADGE_STYLES: Record<QuotationStatus, string> = {
  SENT: 'bg-brand-green-tint text-brand-green-dark',
  ACCEPTED: 'bg-brand-green-tint text-brand-green-dark',
  REJECTED: 'bg-brand-red-tint text-brand-red',
  CANCELLED: 'bg-brand-line text-brand-muted',
};

export interface ClientQuotationCardProps {
  readonly quotation: QuotationSummary;
  /** US 9: dispara la confirmación de contratación. */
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

function formatPlazo(minutes: number): string {
  if (minutes >= 1440) {
    const days = Math.round(minutes / 1440);
    return `Plazo: ${days} ${days === 1 ? 'día' : 'días'}`;
  }
  if (minutes >= 60) {
    const hours = Math.round(minutes / 60);
    return `Plazo: ${hours} hs`;
  }
  return `Plazo: ${minutes} min`;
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
          ? 'rounded-card border-2 border-brand-green bg-white p-6 shadow-sm'
          : quotation.status === 'REJECTED'
            ? 'rounded-card border border-brand-line bg-white p-6 opacity-70 shadow-sm'
            : 'rounded-card border border-brand-line bg-white p-6 shadow-sm'
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        {/* Identidad del profesional */}
        <div className="flex min-w-0 items-start gap-3.5">
          <ProfessionalPhoto badge={quotation.badge} identityVerified={quotation.identityVerified} size="md">
          {quotation.professionalImageUrl ? (
            <img loading="lazy"
              src={toMediaSrc(quotation.professionalImageUrl)}
              alt=""
              className="h-12 w-12 flex-shrink-0 rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-brand-green-tint text-sm font-bold text-brand-green-dark"
            >
              {getInitials(quotation.professionalName)}
            </span>
          )}
          </ProfessionalPhoto>

          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-brand-ink">
              {quotation.professionalName}
            </h2>

            {quotation.averageRating != null ? (
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-muted">
                <span className="flex items-center gap-0.5 font-medium text-brand-warning-ink">
                  <Star className="h-3.5 w-3.5 fill-brand-warning text-brand-warning" aria-hidden="true" />
                  {quotation.averageRating.toFixed(1)}
                </span>
                <span>·</span>
                <span>
                  {quotation.totalReviews ?? 0}{' '}
                  {(quotation.totalReviews ?? 0) === 1 ? 'trabajo' : 'trabajos'}
                </span>
              </div>
            ) : (
              <p className="mt-0.5 text-xs text-brand-muted">
                Cotización del {formatSolicitudDate(quotation.createdAt)}
              </p>
            )}

            {hasDistance ? (
              <div className="mt-1">
                <span
                  data-testid="quotation-distance-badge"
                  className="inline-flex items-center gap-1 rounded-full bg-brand-ice px-2 py-0.5 text-xs font-semibold text-brand-blue"
                >
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {formatDistanceBadge(quotation.distanceKm)}
                </span>
              </div>
            ) : (
              <div className="mt-1">
                <span
                  data-testid="quotation-distance-fallback"
                  className="text-xs font-medium text-brand-muted"
                >
                  {DISTANCE_FALLBACK}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Costo de visita a pagar y cotización particular */}
        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-brand-muted">Cotización del trabajo</p>
          <p className="text-lg font-bold text-brand-ink">{currencyFormatter.format(quotation.amount)}</p>
          <p className="mt-1 text-xs font-medium text-brand-muted">Costo de visita a pagar</p>
          <p className="text-xl font-bold text-brand-green-dark">
            {quotation.visitCost != null ? currencyFormatter.format(quotation.visitCost) : 'No informado'}
          </p>
          <p className="mt-0.5 text-xs text-brand-muted">
            {formatPlazo(quotation.estimatedMinutes)}
          </p>
          <span
            data-testid={`quotation-status-${quotation.status.toLowerCase()}`}
            aria-label={`Estado: ${STATUS_LABELS[quotation.status]}`}
            className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[quotation.status]}`}
          >
            {quotation.status === 'ACCEPTED' && (
              <Check className="mr-1 inline h-3 w-3" aria-hidden="true" />
            )}
            {STATUS_LABELS[quotation.status]}
          </span>
        </div>
      </div>

      {/* Mensaje de propuesta */}
      {quotation.note ? (
        <p className="mt-3.5 whitespace-pre-line text-sm text-brand-muted leading-relaxed">
          {quotation.note}
        </p>
      ) : null}

      {/* Botones de acción */}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Link
          to={`/profesionales/${quotation.professionalId}`}
          data-testid="view-detail-button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-line bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-ice focus:outline-none focus:ring-2 focus:ring-brand-blue"
        >
          <User className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
          Ver perfil completo
        </Link>

        {quotation.status === 'SENT' && (
          <button
            type="button"
            disabled
            data-testid="client-quotation-chat-locked"
            title="El chat se habilita cuando aceptes la cotización"
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-line bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-muted opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Chat
          </button>
        )}

        {canAccept && (
          <button
            type="button"
            data-testid="accept-quotation-button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-line bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-ice focus:outline-none focus:ring-2 focus:ring-brand-green disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isAccepting}
            onClick={() => onAccept?.(quotation)}
          >
            {isAccepting ? 'Procesando...' : 'Contratar'}
          </button>
        )}

        {quotation.status === 'ACCEPTED' && quotation.conversationId != null && (
          <Link
            to={chatConversationPath(quotation.conversationId)}
            data-testid="client-quotation-chat-button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-green bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-green transition-colors hover:bg-brand-green-tint"
          >
            Chat
          </Link>
        )}
      </div>
    </article>
  );
}
