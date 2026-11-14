import { Calendar, MapPin, Wrench } from 'lucide-react';
import type { ServiceRequestComparisonHeader } from '../../types/quotation';
import { UrgentBadge } from './UrgentBadge';
import { IMMEDIATE_AVAILABILITY_LABEL } from '../../types/solicitud';

export interface SolicitudSummaryHeaderProps {
  readonly solicitud: ServiceRequestComparisonHeader | {
    readonly id: number;
    readonly title: string;
    readonly description: string;
    readonly status: string;
    readonly serviceLocation: string;
    readonly tradeName?: string | null;
    readonly availability?: string | null;
    readonly isUrgent?: boolean;
  };
  readonly quotationsCount: number;
}

function formatStatus(status: string): string {
  if (status === 'OPEN' || status === 'IN_QUOTATION') {
    return 'Activa';
  }
  if (status === 'HIRED') {
    return 'Contratada';
  }
  if (status === 'COMPLETED') {
    return 'Finalizada';
  }
  if (status === 'CANCELLED') {
    return 'Cancelada';
  }
  if (status === 'CLOSED') {
    return 'Cerrado';
  }
  return status;
}

export function SolicitudSummaryHeader({
  solicitud,
  quotationsCount,
}: SolicitudSummaryHeaderProps) {
  const statusLabel = formatStatus(solicitud.status);
  const countLabel =
    quotationsCount === 1 ? '1 cotización' : `${quotationsCount} cotizaciones`;

  return (
    <article
      aria-label={`Resumen de solicitud #${solicitud.id}`}
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex flex-wrap items-center gap-2 text-sm font-medium text-brand-muted">
          Solicitud #{solicitud.id} · {statusLabel}
          {solicitud.isUrgent === true && <UrgentBadge />}
        </span>
        <span className="rounded-full bg-brand-green-tint px-3 py-1 text-xs font-semibold text-brand-green-dark">
          {countLabel}
        </span>
      </div>

      <h1 className="mt-2 font-heading text-xl font-bold text-brand-ink md:text-2xl">
        {solicitud.title}
      </h1>

      {solicitud.description && (
        <p className="mt-2 text-sm text-brand-muted leading-relaxed">
          {solicitud.description}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-brand-muted">
        {solicitud.tradeName && (
          <div className="inline-flex items-center gap-1.5">
            <Wrench className="h-4 w-4 text-brand-muted" aria-hidden="true" />
            <span>{solicitud.tradeName}</span>
          </div>
        )}

        {solicitud.serviceLocation && (
          <div className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-brand-muted" aria-hidden="true" />
            <span>{solicitud.serviceLocation}</span>
          </div>
        )}

        {solicitud.isUrgent === true && !solicitud.availability && (
          <div className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-brand-muted" aria-hidden="true" />
            <span>{IMMEDIATE_AVAILABILITY_LABEL}</span>
          </div>
        )}

        {solicitud.availability && (
          <div className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-brand-muted" aria-hidden="true" />
            <span>{solicitud.availability}</span>
          </div>
        )}
      </div>
    </article>
  );
}
