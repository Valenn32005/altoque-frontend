/**
 * Tarjeta de un presupuesto recibido por el Cliente (US 19C).
 *
 * <p>Muestra la distancia congelada al momento del envío como badge
 * (`A 2,4 km`). Si el backend no pudo calcularla, cae en un texto explícito y
 * nunca renderiza coordenadas ni un valor engañoso como `A 0 km`.</p>
 */
import { MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { QuotationSummary, QuotationStatus } from '../../types/quotation';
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

export interface ClientQuotationCardProps {
  readonly quotation: QuotationSummary;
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
}: ClientQuotationCardProps) {
  const hasDistance =
    quotation.distanceKm !== null &&
    Number.isFinite(quotation.distanceKm) &&
    quotation.distanceKm >= 0;

  return (
    <article
      data-testid="client-quotation-card"
      className="rounded-card border border-brand-line bg-white p-5 shadow-sm"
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

        <span className="rounded-full bg-brand-green-tint px-2.5 py-0.5 text-xs font-semibold text-brand-green">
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
    </article>
  );
}
