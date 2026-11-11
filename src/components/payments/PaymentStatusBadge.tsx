/**
 * Badge del estado del pago en pantallas del CLIENTE (US 13). Usa solo los tokens de la
 * tabla "Estados y Colores por Rol" del spec: verde de marca, ámbar y slate; sin azul.
 */
import type { PaymentStatus } from '../../types/payment';

export const PAYMENT_STATUS_LABELS: Readonly<Record<PaymentStatus, string>> = {
  RETAINED: 'Retenido',
  PENDING_RELEASE: 'Pendiente de liberación',
  CREDITED: 'Acreditado',
  REFUNDED: 'Reembolsado',
};

export const PAYMENT_STATUS_BADGE_STYLES: Readonly<Record<PaymentStatus, string>> = {
  RETAINED: 'bg-brand-green-tint text-brand-green-dark',
  PENDING_RELEASE: 'bg-amber-100 text-amber-800',
  CREDITED: 'bg-brand-green text-white',
  REFUNDED: 'bg-brand-line text-brand-ink',
};

export interface PaymentStatusBadgeProps {
  readonly status: PaymentStatus;
}

export function PaymentStatusBadge({ status }: PaymentStatusBadgeProps) {
  return (
    <span
      data-testid="payment-status-badge"
      data-status={status}
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${PAYMENT_STATUS_BADGE_STYLES[status]}`}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}
