import type { ProfessionalQuotationStatus } from '../../types/quotation';

export interface QuotationStatusBadgeProps {
  readonly status: ProfessionalQuotationStatus;
  readonly className?: string;
}

const STATUS_CONFIG: Record<
  ProfessionalQuotationStatus,
  { readonly label: string; readonly badgeClass: string }
> = {
  SENT: {
    label: 'Enviada',
    badgeClass: 'bg-brand-warning-tint text-brand-warning-ink border-brand-warning-line',
  },
  ACCEPTED: {
    label: 'Aceptada',
    badgeClass: 'bg-brand-green-tint text-brand-green-dark border-brand-green/30',
  },
  COMPLETED: {
    label: 'Finalizada',
    badgeClass: 'bg-brand-green text-white border-brand-green',
  },
  REJECTED: {
    label: 'Rechazada',
    badgeClass: 'bg-brand-danger-tint text-brand-danger-ink border-brand-danger-line',
  },
  CANCELLED: {
    label: 'Cancelada',
    badgeClass: 'bg-brand-ice text-brand-ink border-brand-line',
  },
};

export function QuotationStatusBadge({
  status,
  className = '',
}: QuotationStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    badgeClass: 'bg-brand-ice text-brand-ink border-brand-line',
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
