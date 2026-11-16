import { Link } from 'react-router-dom';
import {
  clientPaymentDetailPath,
  professionalSolicitudDetailPath,
} from '../../constants/routes';
import type { ClientWorkHistoryItemDTO } from '../../types/clientWorkHistory';
import { formatWorkDate } from '../../utils/workHistoryDate';

export interface ClientWorkHistoryCardProps {
  readonly item: ClientWorkHistoryItemDTO;
  readonly onActionClick?: (serviceRequestId: number) => void;
}

export function ClientWorkHistoryCard({
  item,
  onActionClick,
}: ClientWorkHistoryCardProps) {
  const formattedDate = formatWorkDate(item.workDate);
  const hasPayment = item.paymentId !== null;

  return (
    <article
      data-testid={`client-work-history-card-${item.serviceRequestId}`}
      className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm transition hover:shadow-md"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        {/* Enmienda 2 (2026-11-15): CLOSED es un trabajo finalizado con pago ya
            liberado; se muestra como "Pagado" con un verde más oscuro. */}
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 ${
            item.status === 'CLOSED'
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {item.status === 'CLOSED' && (
            <span aria-hidden="true" className="mr-1">
              ✓
            </span>
          )}
          <span>{item.status === 'CLOSED' ? 'Pagado' : 'Completado'}</span>
        </span>
        <span className="text-brand-muted">·</span>
        <span className="font-mono text-brand-muted">#SRV-{item.serviceRequestId}</span>
      </div>

      <h2 className="mt-2 font-heading text-xl font-bold text-brand-ink">
        {item.title}
      </h2>

      {item.description && (
        <p className="mt-1 text-sm text-brand-muted line-clamp-2">
          {item.description}
        </p>
      )}

      <div className="mt-3 flex items-center gap-2 text-xs text-brand-muted">
        <span>
          Profesional:{' '}
          <strong className="font-medium text-brand-ink">{item.professionalName || 'No disponible'}</strong>
        </span>
        <span>·</span>
        <span>{formattedDate}</span>
      </div>

      <div className="mt-4 grid gap-2 pt-2 sm:grid-cols-2">
        <Link
          to={professionalSolicitudDetailPath(item.serviceRequestId)}
          onClick={() => onActionClick?.(item.serviceRequestId)}
          className="inline-flex w-full items-center justify-center rounded-xl border border-brand-line bg-white py-2.5 text-center text-sm font-semibold text-brand-ink transition hover:border-brand-green hover:bg-brand-green-tint/20 focus:outline-none focus:ring-2 focus:ring-brand-green/20"
        >
          Ver detalle del trabajo
        </Link>
        {hasPayment ? (
          <Link
            to={clientPaymentDetailPath(item.paymentId)}
            onClick={() => onActionClick?.(item.serviceRequestId)}
            className="inline-flex w-full items-center justify-center rounded-xl border border-brand-line bg-white py-2.5 text-center text-sm font-semibold text-brand-green transition hover:border-brand-green hover:bg-brand-green-tint/20 focus:outline-none focus:ring-2 focus:ring-brand-green/20"
          >
            Ver pago →
          </Link>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-xl border border-brand-line bg-slate-50 py-2.5 text-center text-sm font-semibold text-brand-muted"
          >
            Ver pago →
          </button>
        )}
      </div>
    </article>
  );
}
