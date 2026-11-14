/**
 * Aviso de "En reclamo" del pago (US 13): se muestra solo cuando hay una disputa abierta.
 * No informa plazos ni el circuito interno de los fondos. No implementa el flujo de
 * reclamos (US 15). Pantalla de cliente: sin azul.
 */
import type { PaymentStatus } from '../../types/payment';

export interface ReleaseWindowNoticeProps {
  readonly status: PaymentStatus;
  readonly hasOpenDispute: boolean;
}

export function ReleaseWindowNotice({ status, hasOpenDispute }: ReleaseWindowNoticeProps) {
  if (!hasOpenDispute || (status !== 'RETAINED' && status !== 'PENDING_RELEASE')) {
    return null;
  }

  return (
    <div
      role="status"
      data-testid="dispute-banner"
      className="rounded-card border border-brand-warning-line bg-brand-warning-tint p-4 text-sm text-brand-warning-ink"
    >
      <p className="font-semibold">En reclamo</p>
      <p className="mt-1">
        Hay un reclamo abierto sobre este pago. Te vamos a avisar cuando se resuelva.
      </p>
    </div>
  );
}
