import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Clock,
  DollarSign,
  ExternalLink,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import { professionalSolicitudDetailPath } from '../../constants/routes';
import { useProfessionalQuotationDetail } from '../../hooks/useProfessionalQuotationDetail';
import { UserAvatar } from '../ui/UserAvatar';
import { ActiveWorkDialog } from './ActiveWorkDialog';
import { QuotationStatusBadge } from './QuotationStatusBadge';
import { VerCotizacionButton } from './VerCotizacionButton';

export interface ProfessionalQuotationDetailModalProps {
  readonly quotationId: number | null;
  /** Solicitud asociada, usada si el detalle deja de estar disponible. */
  readonly serviceRequestId?: number | null;
  /** Título del trabajo para el fallback de trabajo activo. */
  readonly workTitle?: string | null;
  readonly onClose: () => void;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function ProfessionalQuotationDetailModal({
  quotationId,
  serviceRequestId,
  workTitle,
  onClose,
}: ProfessionalQuotationDetailModalProps) {
  const { quotation, isLoading, error, errorCode, refetch } =
    useProfessionalQuotationDetail(quotationId);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [isFallbackOpen, setIsFallbackOpen] = useState(false);

  const isActiveWorkError =
    (errorCode === 'NOT_FOUND' || errorCode === 'FORBIDDEN') &&
    serviceRequestId != null;

  useEffect(() => {
    if (!quotationId) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [quotationId, onClose]);

  if (!quotationId) {
    return null;
  }

  const hours = quotation ? Math.floor(quotation.estimatedMinutes / 60) : 0;
  const minutes = quotation ? quotation.estimatedMinutes % 60 : 0;
  const timeFormatted =
    hours > 0
      ? `${hours}h ${minutes > 0 ? `${minutes}m` : ''}`.trim()
      : `${minutes}m`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quotation-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-night/50 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-brand-line px-6 py-4">
          <div>
            <span className="text-xs font-semibold text-brand-muted">
              Detalle de Cotización #{quotationId}
            </span>
            <h2
              id="quotation-detail-title"
              className="font-heading text-lg font-bold text-brand-ink"
            >
              {quotation?.serviceRequest.title ?? 'Cargando información...'}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Cerrar detalle"
            onClick={onClose}
            className="rounded-full p-1.5 text-brand-muted transition hover:bg-brand-soft hover:text-brand-ink"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading && (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-3">
              <div
                role="status"
                aria-label="Cargando detalle"
                className="h-8 w-8 animate-spin rounded-full border-4 border-brand-blue border-t-transparent"
              />
              <span className="text-sm text-brand-muted">
                Cargando datos de la cotización...
              </span>
            </div>
          )}

          {!isLoading && error && (
            <div
              className={
                isActiveWorkError
                  ? 'rounded-xl border border-brand-green/30 bg-brand-green-tint p-5 text-center'
                  : 'rounded-xl border border-rose-200 bg-rose-50 p-5 text-center'
              }
            >
              {isActiveWorkError ? (
                <>
                  <p className="text-sm font-semibold text-brand-green-dark">
                    Este servicio ya está activo
                  </p>
                  <p className="mt-1 text-sm text-brand-muted">
                    La cotización fue aceptada y el trabajo está en curso.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsFallbackOpen(true)}
                    className="mt-3 rounded-full bg-brand-blue px-4 py-1.5 text-xs font-bold text-white transition hover:bg-brand-blue-dark"
                  >
                    Ver estado del trabajo
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-rose-700">{error}</p>
                  <button
                    type="button"
                    onClick={refetch}
                    className="mt-3 rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700"
                  >
                    Reintentar
                  </button>
                </>
              )}
            </div>
          )}

          {!isLoading && !error && quotation && (
            <div className="space-y-6">
              {/* Resumen principal */}
              <div className="grid grid-cols-1 gap-4 rounded-xl bg-brand-ice/60 p-4 sm:grid-cols-3">
                <div className="flex flex-col">
                  <span className="text-xs text-brand-muted">Monto Presupuestado</span>
                  <div className="mt-1 flex items-center gap-1 font-heading text-xl font-bold text-brand-ink">
                    <DollarSign size={18} className="text-brand-blue" aria-hidden="true" />
                    <span>{formatCurrency(quotation.amount)}</span>
                  </div>
                </div>

                <div className="flex flex-col">
                  <span className="text-xs text-brand-muted">Tiempo Estimado</span>
                  <div className="mt-1 flex items-center gap-1 font-heading text-lg font-bold text-brand-ink">
                    <Clock size={18} className="text-brand-muted" aria-hidden="true" />
                    <span>{timeFormatted}</span>
                  </div>
                </div>

                <div className="flex flex-col">
                  <span className="text-xs text-brand-muted">Estado Actual</span>
                  <div className="mt-1">
                    <QuotationStatusBadge status={quotation.status} />
                  </div>
                </div>
              </div>

              {/* Nota y especificaciones */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                  Nota / Aclaraciones del Cotización
                </h4>
                <div className="mt-2 rounded-card border border-brand-line/70 bg-white p-4 text-sm text-brand-ink whitespace-pre-wrap">
                  {quotation.note ? (
                    quotation.note
                  ) : (
                    <span className="italic text-brand-muted">
                      No incluiste notas aclaratorias en este cotización.
                    </span>
                  )}
                </div>
              </div>

              {/* Datos del Cliente y Solicitud */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-card border border-brand-line/60 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                    Cliente Solicitante
                  </h4>
                  <div className="mt-3 flex items-center gap-2.5">
                    <UserAvatar
                      name={quotation.client.fullName}
                      imageUrl={quotation.client.profilePhotoUrl}
                      size="sm"
                    />
                    <div>
                      <div className="text-sm font-bold text-brand-ink">
                        {quotation.client.fullName}
                      </div>
                      {quotation.client.phone && (
                        <div className="text-xs text-brand-muted">
                          {quotation.client.phone}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-card border border-brand-line/60 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-muted">
                    Ubicación y Distancia
                  </h4>
                  <div className="mt-3 space-y-1 text-sm text-brand-ink">
                    {quotation.distanceKm !== null && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-blue">
                        <Navigation size={14} aria-hidden="true" />
                        <span>A ~{quotation.distanceKm} km de tu ubicación</span>
                      </div>
                    )}
                    {quotation.serviceRequest.serviceLocation && (
                      <div className="flex items-center gap-1.5 text-xs text-brand-muted">
                        <MapPin size={14} aria-hidden="true" />
                        <span>{quotation.serviceRequest.serviceLocation}</span>
                      </div>
                    )}
                    {(quotation.status === 'ACCEPTED' || quotation.status === 'COMPLETED') &&
                      quotation.serviceRequest.serviceAddressNormalized && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-ink">
                        <MapPin size={14} aria-hidden="true" />
                        <span>Dirección: {quotation.serviceRequest.serviceAddressNormalized}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Solicitud asociada */}
              <div className="rounded-card border border-brand-line/70 bg-brand-ice/30 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-brand-muted">
                      Solicitud #{quotation.serviceRequest.id}
                    </span>
                    <h5 className="font-heading text-sm font-bold text-brand-ink">
                      {quotation.serviceRequest.title}
                    </h5>
                    <p className="mt-1 text-xs text-brand-muted line-clamp-2">
                      {quotation.serviceRequest.description}
                    </p>
                  </div>
                  <VerCotizacionButton
                    serviceRequestId={quotation.serviceRequest.id}
                    serviceRequestStatus={quotation.serviceRequest.status}
                    quotationStatus={quotation.status}
                    workTitle={quotation.serviceRequest.title}
                    to={professionalSolicitudDetailPath(quotation.serviceRequest.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-brand-blue px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-blue-dark"
                  >
                    <span>Ver solicitud</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </VerCotizacionButton>
                </div>
              </div>

              {/* Trazabilidad de fechas */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-line/60 pt-3 text-xs text-brand-muted">
                <span className="flex items-center gap-1">
                  <Calendar size={13} aria-hidden="true" />
                  Enviada: {formatDate(quotation.createdAt)}
                </span>
                <span>Última actualización: {formatDate(quotation.updatedAt)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-brand-line bg-brand-soft/50 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-brand-line bg-white px-5 py-2 text-xs font-bold text-brand-ink transition hover:bg-brand-soft"
          >
            Cerrar
          </button>
        </div>
      </div>

      {serviceRequestId != null && (
        <ActiveWorkDialog
          isOpen={isFallbackOpen}
          serviceRequestId={serviceRequestId}
          workTitle={workTitle}
          onClose={() => setIsFallbackOpen(false)}
        />
      )}
    </div>
  );
}
