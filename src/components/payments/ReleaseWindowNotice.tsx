/**
 * Aviso de la ventana de revisión del pago (US 13): tiempo restante hasta `releaseDueAt`
 * (valor informado por el backend, nunca fijado a mano) o "En reclamo" si hay una disputa
 * abierta. No implementa el flujo de reclamos (US 15). Pantalla de cliente: sin azul.
 */
import { useNow } from '../../hooks/useNow';
import type { PaymentStatus } from '../../types/payment';
import { formatDateTime, formatRemainingReleaseTime, getRemainingRelease } from '../../utils/paymentFormat';

export interface ReleaseWindowNoticeProps {
  readonly status: PaymentStatus;
  readonly releaseDueAt: string | null;
  readonly hasOpenDispute: boolean;
}

export function ReleaseWindowNotice({ status, releaseDueAt, hasOpenDispute }: ReleaseWindowNoticeProps) {
  const now = useNow();

  if (hasOpenDispute && (status === 'RETAINED' || status === 'PENDING_RELEASE')) {
    return (
      <div
        role="status"
        data-testid="dispute-banner"
        className="rounded-mark border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
      >
        <p className="font-semibold">En reclamo</p>
        <p className="mt-1">
          Hay un reclamo abierto: el pago permanece retenido sin cambios hasta que se resuelva y
          quede acreditado o reembolsado.
        </p>
      </div>
    );
  }

  if (status !== 'PENDING_RELEASE' || releaseDueAt === null || getRemainingRelease(releaseDueAt, now) === null) {
    return null;
  }

  const remaining = getRemainingRelease(releaseDueAt, now);
  const expired = remaining?.expired ?? false;

  return (
    <div
      role="status"
      data-testid="release-window-notice"
      className="rounded-mark border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <p className="font-semibold">Ventana de revisión activa</p>
      <p className="mt-1" data-testid="release-window-remaining">
        {formatRemainingReleaseTime(releaseDueAt, now)}
        {expired ? '' : ' para la liberación automática de los fondos.'}
      </p>
      <p className="mt-1 text-xs text-amber-800">
        Vence el {formatDateTime(releaseDueAt)}. Durante este plazo podés revisar la conformidad
        del trabajo.
      </p>
    </div>
  );
}
