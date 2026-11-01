import type { QuotationStatus } from '../../types/quotation';

export interface QuotationStatusBadgeProps {
  readonly status: QuotationStatus;
  readonly className?: string;
}

const STATUS_CONFIG: Record<
  QuotationStatus,
  { readonly label: string; readonly badgeClass: string }
> = {
  SENT: {
    label: 'Enviada',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  ACCEPTED: {
    label: 'Aceptada',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  REJECTED: {
    label: 'Rechazada',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
  },
  CANCELLED: {
    label: 'Cancelada',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export function QuotationStatusBadge({
  status,
  className = '',
}: QuotationStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  };

  return (
    <span
      data-testid={`quotation-status-badge-${status.toLowerCase()}`}
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${config.badgeClass} ${className}`}
    >
      {config.label}
    </span>
  );
}
