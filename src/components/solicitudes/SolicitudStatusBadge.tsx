/**
 * Badge de estado de una solicitud (US 17). Compartido con US 18.
 */
import type { ServiceRequestStatus } from '../../types/solicitud';
import { STATUS_BADGE_STYLES, STATUS_LABELS } from '../../utils/solicitudStatus';

export interface SolicitudStatusBadgeProps {
  readonly status: ServiceRequestStatus;
}

export function SolicitudStatusBadge({ status }: SolicitudStatusBadgeProps) {
  return (
    <span
      data-testid="solicitud-status-badge"
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
