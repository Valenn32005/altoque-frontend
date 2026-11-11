/**
 * Badge del estado del pago en pantallas del CLIENTE (US 13). Usa solo los tokens de la
 * tabla "Estados y Colores por Rol" del spec: verde de marca, ámbar y slate; sin azul.
 */
import type { PaymentStatus } from '../../types/payment';

export const PAYMENT_STATUS_LABELS: Readonly<Record<PaymentStatus, string>> = {
  // Al cliente no se le explica el circuito interno de los fondos: para él, todo pago aprobado es "Pagado".
  RETAINED: 'Pagado',
  PENDING_RELEASE: 'Pagado',
  CREDITED: 'Pagado',
  REFUNDED: 'Reembolsado',
};

export const PAYMENT_STATUS_BADGE_STYLES: Readonly<Record<PaymentStatus, string>> = {
  RETAINED: 'bg-brand-green-tint text-brand-green-dark',
  PENDING_RELEASE: 'bg-brand-green-tint text-brand-green-dark',
  CREDITED: 'bg-brand-green-tint text-brand-green-dark',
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
