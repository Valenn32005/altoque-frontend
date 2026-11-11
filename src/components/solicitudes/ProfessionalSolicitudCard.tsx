/**
 * Tarjeta de una solicitud en el panel del profesional (US-4A / US 19A).
 * No renderiza datos privados del cliente: `clientId`, contacto, dirección
 * exacta, precio ni fotos. Sí muestra la distancia y el badge de urgencia.
 */
import { Link } from 'react-router-dom';
import type { ProfessionalServiceRequestSummary } from '../../types/professionalSolicitud';
import {
  formatDistanceBadge,
  formatSolicitudDate,
  getSolicitudDescription,
  getSolicitudLocation,
  getSolicitudTitle,
  getSolicitudTradeName,
} from '../../utils/solicitudFormat';
import { professionalSolicitudDetailPath } from '../../constants/routes';
import { SolicitudStatusBadge } from './SolicitudStatusBadge';

export interface ProfessionalSolicitudCardProps {
  readonly solicitud: ProfessionalServiceRequestSummary;
  /** Abre el formulario de cotización directamente desde la lista. */
  readonly onQuote?: (solicitud: ProfessionalServiceRequestSummary) => void;
  /**
   * Anti-duplicado (US-4B): si el profesional ya envió una cotización
   * (status SENT), el botón de cotizar se reemplaza por un badge estático.
   */
  readonly hasSentQuotation?: boolean;
  /** Cancela la cotización enviada; si falta, no se muestra el botón. */
  readonly onCancelQuotation?: (
    solicitud: ProfessionalServiceRequestSummary
  ) => void;
}

export function ProfessionalSolicitudCard({
  solicitud,
  onQuote,
  hasSentQuotation = false,
  onCancelQuotation,
}: ProfessionalSolicitudCardProps) {
  const title = getSolicitudTitle(solicitud.title);

  return (
    <article className="rounded-card border border-brand-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
            {getSolicitudTradeName(solicitud.tradeName)}
          </p>
          <h2 className="mt-1 truncate text-base font-bold text-brand-ink">
            {title}
          </h2>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {solicitud.isUrgent && (
            <span
              data-testid="solicitud-urgent-badge"
              className="inline-flex items-center rounded-full border border-brand-red/30 bg-brand-red-tint px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-brand-red"
            >
              Urgente
            </span>
          )}
          <SolicitudStatusBadge status={solicitud.status} />
        </div>
      </div>

      <p className="mt-2 line-clamp-2 text-sm text-brand-muted">
        {getSolicitudDescription(solicitud.description)}
      </p>

      <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-muted">
        <div>
          <dt className="sr-only">Zona</dt>
          <dd>{getSolicitudLocation(solicitud.serviceLocation)}</dd>
        </div>
        <div>
          <dt className="sr-only">Distancia</dt>
          <dd>{formatDistanceBadge(solicitud.distanceKm)}</dd>
        </div>
        {solicitud.clientRating != null && (
          <div>
            <dt className="sr-only">Calificación del cliente</dt>
            <dd
              aria-label={`Calificación del cliente ${solicitud.clientRating.toFixed(1)} de 5`}
            >
              Cliente ★ {solicitud.clientRating.toFixed(1)}
            </dd>
          </div>
        )}
        <div>
          <dt className="sr-only">Fecha de publicación</dt>
          <dd>{formatSolicitudDate(solicitud.createdAt)}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          to={professionalSolicitudDetailPath(solicitud.id)}
          aria-label={`Ver detalle de ${title}`}
          className="inline-flex items-center justify-center rounded-full bg-brand-blue px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Ver detalle
        </Link>
        {hasSentQuotation ? (
          <>
            <span
              data-testid="quotation-sent-badge"
              className="inline-flex items-center gap-1 rounded-full border border-brand-green/30 bg-brand-green-tint px-4 py-2 text-sm font-bold text-brand-green-dark"
            >
              <span aria-hidden="true">✓</span>
              Cotización enviada
            </span>
            {onCancelQuotation !== undefined && (
              <button
                type="button"
                onClick={() => onCancelQuotation(solicitud)}
                aria-label={`Cancelar cotización de ${title}`}
                className="inline-flex items-center justify-center rounded-full border border-rose-300 px-4 py-2 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-50"
              >
                Cancelar cotización
              </button>
            )}
          </>
        ) : (
          onQuote !== undefined && (
            <button
              type="button"
              onClick={() => onQuote(solicitud)}
              aria-label={`Enviar cotización para ${title}`}
              className="inline-flex items-center justify-center rounded-full border border-brand-blue px-4 py-2 text-sm font-bold text-brand-blue transition-colors hover:bg-brand-blue-tint"
            >
              Cotizar
            </button>
          )
        )}
      </div>
    </article>
  );
}
