/**
 * Detalle de una solicitud para el profesional (US-4A).
 */
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { MockScenarioSelector } from '../components/solicitudes/MockScenarioSelector';
import { SolicitudDetailSkeleton } from '../components/solicitudes/SolicitudDetailSkeleton';
import { SolicitudPhotoGallery } from '../components/solicitudes/SolicitudPhotoGallery';
import { SolicitudStatusBadge } from '../components/solicitudes/SolicitudStatusBadge';
import { Button } from '../components/ui/Button';
import { PROFESSIONAL_SOLICITUDES_PATH } from '../constants/routes';
import { useProfessionalSolicitudDetail } from '../hooks/useProfessionalSolicitudDetail';
import { SOLICITUD_NOT_AVAILABLE_MESSAGE } from '../hooks/useProfessionalSolicitudDetail';
import type {
  ProfessionalSolicitudErrorCode,
  ProfessionalSolicitudUiError,
} from '../types/professionalSolicitud';
import {
  formatDistanceKm,
  formatSolicitudDate,
  getSolicitudAvailability,
  getSolicitudDescription,
  getSolicitudLocation,
  getSolicitudTitle,
  getSolicitudTradeName,
  parseSolicitudRouteId,
} from '../utils/solicitudFormat';
import type { ProfessionalSolicitudMockScenario } from '../utils/professionalSolicitudMockScenario';
import { getProfessionalSolicitudMockScenario } from '../utils/professionalSolicitudMockScenario';

const RETRYABLE_ERROR_CODES: readonly ProfessionalSolicitudErrorCode[] = [
  'VALIDATION_ERROR',
  'SERVER_ERROR',
  'NETWORK_ERROR',
];

function isRetryableError(error: ProfessionalSolicitudUiError): boolean {
  return RETRYABLE_ERROR_CODES.includes(error.code);
}

export function ProfessionalSolicitudDetailPage() {
  const { id } = useParams<{ id: string }>();
  const solicitudId = parseSolicitudRouteId(id);
  const { status, solicitud, error, retry } =
    useProfessionalSolicitudDetail(solicitudId);

  const [scenario, setScenario] = useState<ProfessionalSolicitudMockScenario>(
    getProfessionalSolicitudMockScenario,
  );
  const isMockEnabled = import.meta.env.VITE_ENABLE_MOCK_API === 'true';

  const handleScenarioChange = useCallback(
    (nextScenario: ProfessionalSolicitudMockScenario): void => {
      setScenario(nextScenario);
      retry();
    },
    [retry],
  );

  if (status === 'unauthorized') {
    return null;
  }

  return (
    <DashboardLayout variant="professional" searchPlaceholder={null}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={PROFESSIONAL_SOLICITUDES_PATH}
          className="text-sm font-semibold text-brand-blue hover:underline"
        >
          ← Volver al listado
        </Link>

        {isMockEnabled && (
          <MockScenarioSelector
            value={scenario}
            onChange={handleScenarioChange}
            className="flex flex-wrap items-center justify-end gap-2"
          />
        )}
      </div>

      {status === 'idle' && (
        <section className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <h1 className="font-heading text-2xl font-bold text-brand-ink">
            Solicitud no encontrada
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            El enlace no corresponde a una solicitud válida.
          </p>
        </section>
      )}

      {status === 'not-found' && (
        <section className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <h1 className="font-heading text-2xl font-bold text-brand-ink">
            {SOLICITUD_NOT_AVAILABLE_MESSAGE}
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Es posible que la solicitud haya sido cancelada o que ya no esté
            disponible para profesionales.
          </p>
        </section>
      )}

      {status === 'loading' && <SolicitudDetailSkeleton />}

      {status === 'error' && error !== null && (
        <section className="rounded-card border border-red-200 bg-red-50 p-6 text-center">
          <div role="alert">
            <h1 className="font-heading text-lg font-bold text-red-800">
              No pudimos cargar la solicitud
            </h1>
            <p className="mt-2 text-sm text-red-700">{error.message}</p>
          </div>
          {isRetryableError(error) && (
            <div className="mt-4">
              <Button variant="danger" onClick={retry}>
                Reintentar
              </Button>
            </div>
          )}
        </section>
      )}

      {status === 'success' && solicitud !== null && (
        <article className="space-y-6">
          <header className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              {solicitud.isUrgent && (
                <span
                  data-testid="solicitud-urgent-badge"
                  className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-red-700"
                >
                  Urgente
                </span>
              )}
              <h1 className="font-heading text-2xl font-bold text-brand-ink">
                {getSolicitudTitle(solicitud.title)}
              </h1>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs font-medium text-brand-muted">Oficio</dt>
                <dd className="text-brand-ink">
                  {getSolicitudTradeName(solicitud.tradeName)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">Zona</dt>
                <dd className="text-brand-ink">
                  {getSolicitudLocation(solicitud.serviceLocation)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">
                  Disponibilidad
                </dt>
                <dd className="text-brand-ink">
                  {getSolicitudAvailability(solicitud.availability)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">
                  Distancia
                </dt>
                <dd className="text-brand-ink">
                  {formatDistanceKm(solicitud.distanceKm)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">
                  Fecha de publicación
                </dt>
                <dd className="text-brand-ink">
                  {formatSolicitudDate(solicitud.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">Estado</dt>
                <dd className="text-brand-ink">
                  <SolicitudStatusBadge status={solicitud.status} />
                </dd>
              </div>
            </dl>
          </header>

          <section
            aria-labelledby="solicitud-descripcion"
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
          >
            <h2
              id="solicitud-descripcion"
              className="font-heading text-lg font-bold text-brand-ink"
            >
              Descripción del problema
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {getSolicitudDescription(solicitud.description)}
            </p>
          </section>

          <section
            aria-labelledby="solicitud-ubicacion"
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
          >
            <h2
              id="solicitud-ubicacion"
              className="font-heading text-lg font-bold text-brand-ink"
            >
              Ubicación y disponibilidad
            </h2>
            <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-brand-muted">Zona</dt>
                <dd className="text-brand-ink">
                  {getSolicitudLocation(solicitud.serviceLocation)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">
                  Disponibilidad
                </dt>
                <dd className="text-brand-ink">
                  {getSolicitudAvailability(solicitud.availability)}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-label="Fotos de la solicitud"
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
          >
            <SolicitudPhotoGallery
              photos={solicitud.photos}
              solicitudTitle={solicitud.title}
            />
          </section>
        </article>
      )}
    </DashboardLayout>
  );
}
