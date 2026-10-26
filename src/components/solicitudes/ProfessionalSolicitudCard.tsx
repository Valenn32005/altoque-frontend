/**
 * Tarjeta de una solicitud en el panel del profesional (US-4A).
 * No renderiza datos privados del cliente: `clientId`, contacto, dirección
 * exacta, precio, urgencia ni fotos.
 */
import { Link } from 'react-router-dom';
import type { ProfessionalServiceRequestSummary } from '../../types/professionalSolicitud';
import {
  formatDistanceKm,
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
}

export function ProfessionalSolicitudCard({
  solicitud,
}: ProfessionalSolicitudCardProps) {
  const title = getSolicitudTitle(solicitud.title);

  return (
    <article className="rounded-card border border-brand-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
            {getSolicitudTradeName(solicitud.tradeName)}
          </p>
          <h2 className="mt-1 truncate text-base font-bold text-slate-900">
            {title}
          </h2>
        </div>
        <SolicitudStatusBadge status={solicitud.status} />
      </div>

      <p className="mt-2 line-clamp-2 text-sm text-slate-600">
        {getSolicitudDescription(solicitud.description)}
      </p>

      <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <div>
          <dt className="sr-only">Zona</dt>
          <dd>{getSolicitudLocation(solicitud.serviceLocation)}</dd>
        </div>
        <div>
          <dt className="sr-only">Distancia</dt>
          <dd>{formatDistanceKm(solicitud.distanceKm)}</dd>
        </div>
        <div>
          <dt className="sr-only">Fecha de publicación</dt>
          <dd>{formatSolicitudDate(solicitud.createdAt)}</dd>
        </div>
      </dl>

      <div className="mt-4">
        <Link
          to={professionalSolicitudDetailPath(solicitud.id)}
          aria-label={`Ver detalle de ${title}`}
          className="inline-flex items-center justify-center rounded-full bg-brand-blue px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Ver detalle
        </Link>
      </div>
    </article>
  );
}
