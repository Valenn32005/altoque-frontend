import { Link } from 'react-router-dom';
import {
  professionalSolicitudDetailPath,
  professionalWorkSettlementPath,
} from '../../constants/routes';
import type { ProfessionalWorkHistoryItemDTO } from '../../types/workHistory';
import { formatWorkDate } from '../../utils/workHistoryDate';

export interface WorkHistoryCardProps {
  readonly item: ProfessionalWorkHistoryItemDTO;
  readonly onActionClick?: (serviceRequestId: number) => void;
}

export function WorkHistoryCard({ item, onActionClick }: WorkHistoryCardProps) {
  const isHired = item.status === 'HIRED';
  const isClosed = item.status === 'CLOSED';
  // Enmienda 2 (2026-11-15): CLOSED es un trabajo finalizado con pago ya
  // liberado; se muestra como "Pagado" con un verde más oscuro que "Completado".
  const statusLabel = isHired ? 'En curso' : isClosed ? 'Pagado' : 'Completado';
  const badgeClass = isHired
    ? 'bg-blue-50 text-brand-blue'
    : isClosed
      ? 'bg-emerald-100 text-emerald-800'
      : 'bg-emerald-50 text-emerald-700';
  const formattedDate = formatWorkDate(item.workDate);
  const settlementPath = professionalWorkSettlementPath(item.serviceRequestId);

  return (
    <article
      data-testid={`work-history-card-${item.serviceRequestId}`}
      className="rounded-2xl border border-brand-line bg-white p-6 shadow-sm transition hover:shadow-md"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 ${badgeClass}`}
        >
          {isClosed && <span aria-hidden="true" className="mr-1">✓</span>}
          <span>{statusLabel}</span>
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
        <span>Cliente: <strong className="font-medium text-brand-ink">{item.clientName}</strong></span>
        <span>·</span>
        <span>{formattedDate}</span>
      </div>

      <div className="mt-4 grid gap-2 pt-2 sm:grid-cols-2">
        <Link
          to={professionalSolicitudDetailPath(item.serviceRequestId)}
          onClick={() => onActionClick?.(item.serviceRequestId)}
          className="inline-flex w-full items-center justify-center rounded-xl border border-brand-line bg-white py-2.5 text-center text-sm font-semibold text-brand-ink transition hover:border-brand-blue hover:bg-brand-blue-tint/20 focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
        >
          Ver detalle del trabajo
        </Link>
        <Link
          to={settlementPath}
          onClick={() => onActionClick?.(item.serviceRequestId)}
          className="inline-flex w-full items-center justify-center rounded-xl border border-brand-line bg-white py-2.5 text-center text-sm font-semibold text-brand-blue transition hover:border-brand-blue hover:bg-brand-blue-tint/20 focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
        >
          Ver liquidación →
        </Link>
      </div>
    </article>
  );
}
