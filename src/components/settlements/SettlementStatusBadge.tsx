/**
 * Badge del estado de una liquidación en pantallas del PROFESIONAL (US 13). Tokens de la
 * tabla "Estados y Colores por Rol" del spec: azul de marca y ámbar; sin verde de marca.
 */
import type { SettlementStatus } from '../../types/settlement';

export const SETTLEMENT_STATUS_LABELS: Readonly<Record<SettlementStatus, string>> = {
  TRANSFERRED: 'Transferida',
  PENDING_TRANSFER: 'Sin transferir',
  PENDING: 'Pendiente',
};

export const SETTLEMENT_STATUS_BADGE_STYLES: Readonly<Record<SettlementStatus, string>> = {
  TRANSFERRED: 'bg-brand-blue-tint text-brand-blue-dark',
  PENDING_TRANSFER: 'bg-brand-warning-tint text-brand-warning-ink',
  PENDING: 'bg-brand-warning-tint text-brand-warning-ink',
};

export interface SettlementStatusBadgeProps {
  readonly status: SettlementStatus;
}

export function SettlementStatusBadge({ status }: SettlementStatusBadgeProps) {
  return (
    <span
      data-testid="settlement-status-badge"
      data-status={status}
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${SETTLEMENT_STATUS_BADGE_STYLES[status]}`}
    >
      {SETTLEMENT_STATUS_LABELS[status]}
    </span>
  );
}
