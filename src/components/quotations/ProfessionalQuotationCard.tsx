import { Link } from 'react-router-dom';
import { Clock, DollarSign, ExternalLink } from 'lucide-react';
import { professionalSolicitudDetailPath } from '../../constants/routes';
import type { ProfessionalQuotationSummary } from '../../types/quotation';
import { QuotationStatusBadge } from './QuotationStatusBadge';
import { UserAvatar } from '../ui/UserAvatar';
import { isActiveWorkQuotation } from '../../utils/quotationWorkState';
import { ProfessionalClientRatingActions } from '../ratings/ProfessionalClientRatingActions';
import { ProBadge } from '../plans/ProBadge';

export interface ProfessionalQuotationCardProps {
  readonly quotation: ProfessionalQuotationSummary;
  readonly onOpenDetail: (quotationId: number) => void;
  /** Pide cancelar la cotización; solo se ofrece cuando está en estado Enviada. */
  readonly onCancel?: (quotation: ProfessionalQuotationSummary) => void;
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

export function ProfessionalQuotationCard({
  quotation,
  onOpenDetail,
  onCancel,
}: ProfessionalQuotationCardProps) {
  const isActiveWork = isActiveWorkQuotation({
    quotationStatus: quotation.status,
    serviceRequestStatus: quotation.serviceRequest.status,
  });
  const hours = Math.floor(quotation.estimatedMinutes / 60);
  const minutes = quotation.estimatedMinutes % 60;
  const timeFormatted =
    hours > 0
      ? `${hours}h ${minutes > 0 ? `${minutes}m` : ''}`.trim()
      : `${minutes}m`;

  return (
    <div
      data-testid={`quotation-card-${quotation.id}`}
      className="flex flex-col justify-between rounded-card border border-brand-line bg-white p-5 shadow-sm transition hover:shadow-md"
    >
      <div>
        <div className="flex items-start justify-between gap-3 border-b border-brand-line/60 pb-3">
          <div>
            <span className="text-xs font-semibold text-brand-muted">
              Cotización #{quotation.id}
            </span>
            <h3 className="mt-0.5 font-heading text-base font-bold text-brand-ink line-clamp-1">
              {quotation.serviceRequest.title}
            </h3>
            <ProBadge badge={quotation.badge} className="mt-1" />
          </div>
          <QuotationStatusBadge status={quotation.status} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2 text-brand-ink">
            <DollarSign size={16} className="text-brand-blue" aria-hidden="true" />
            <span className="font-bold">{formatCurrency(quotation.amount)}</span>
          </div>
          <div className="flex items-center gap-2 text-brand-muted">
            <Clock size={16} className="text-brand-muted" aria-hidden="true" />
            <span>{timeFormatted} est.</span>
          </div>
          <div className="col-span-2 flex min-w-0 items-center gap-2 text-brand-muted">
            <UserAvatar
              name={quotation.client.fullName}
              imageUrl={quotation.client.profilePhotoUrl}
              size="xs"
            />
            <span className="truncate">Cliente: {quotation.client.fullName}</span>
          </div>
        </div>

        <div className="mt-3 text-xs text-brand-muted">
          Enviada: {formatDate(quotation.createdAt)}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-brand-line/60 pt-3">
        {isActiveWork ? (
          <span />
        ) : (
          <Link
            to={professionalSolicitudDetailPath(quotation.serviceRequest.id)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline"
          >
            <span>Ver solicitud</span>
            <ExternalLink size={13} aria-hidden="true" />
          </Link>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {quotation.status === 'SENT' && onCancel && (
            <button
              type="button"
              onClick={() => onCancel(quotation)}
              aria-label={`Cancelar cotización de ${quotation.serviceRequest.title}`}
              className="rounded-full border border-brand-red px-3.5 py-1.5 text-xs font-bold text-brand-red transition hover:bg-brand-red-tint"
            >
              Cancelar cotización
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenDetail(quotation.id)}
            className="rounded-full bg-brand-blue-tint px-3.5 py-1.5 text-xs font-bold text-brand-blue transition hover:bg-brand-blue hover:text-white"
          >
            Ver Detalle
          </button>
        </div>
      </div>
      <ProfessionalClientRatingActions
        serviceRequestId={quotation.serviceRequest.id}
        serviceRequestStatus={quotation.serviceRequest.status}
        serviceRequestTitle={quotation.serviceRequest.title}
        serviceTradeName={quotation.serviceRequest.tradeName}
        serviceCompletedAt={quotation.serviceRequest.confirmedAt}
        clientName={quotation.client.fullName}
      />
    </div>
  );
}
