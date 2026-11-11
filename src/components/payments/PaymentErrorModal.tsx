/**
 * Modal de error del checkout (US 13): título y mensaje específicos por código de error.
 * Accesible: `alertdialog`, foco inicial dentro, foco atrapado, cierre con Escape y
 * devolución del foco al cerrar. Pantalla de cliente (verde de marca, sin azul).
 */
import { useEffect, useId, useRef } from 'react';
import type { PaymentErrorCode, PaymentUiError } from '../../types/payment';
import { Button } from '../ui/Button';

const ERROR_TITLES: Partial<Record<PaymentErrorCode, string>> = {
  PAYMENT_INSUFFICIENT_FUNDS: 'Fondos insuficientes',
  PAYMENT_DECLINED_BY_ISSUER: 'Pago rechazado',
  PAYMENT_IN_PROGRESS: 'Pago en curso',
  PAYMENT_ALREADY_IN_PROGRESS: 'Pago en curso',
  QUOTATION_CONFLICT: 'La cotización ya no está disponible',
  NETWORK_ERROR: 'Sin conexión',
};

const DEFAULT_TITLE = 'No pudimos procesar el pago';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface PaymentErrorModalProps {
  readonly error: PaymentUiError;
  readonly onClose: () => void;
  /** Se ofrece ante QUOTATION_CONFLICT: vuelve a la lista de cotizaciones y la actualiza. */
  readonly onRefresh?: () => void;
}

export function PaymentErrorModal({ error, onClose, onRefresh }: PaymentErrorModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || dialogRef.current === null) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialogRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  const title = ERROR_TITLES[error.code] ?? DEFAULT_TITLE;
  const canRefresh = error.code === 'QUOTATION_CONFLICT' && onRefresh !== undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        data-testid="payment-error-modal"
        className="w-full max-w-md rounded-card border border-brand-line bg-white p-6 shadow-lg"
      >
        <h2 id={titleId} className="font-heading text-lg font-bold text-brand-ink">
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-sm text-brand-ink">
          {error.message}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cerrar
          </Button>
          {canRefresh ? (
            <Button type="button" variant="brand" onClick={onRefresh}>
              Volver y actualizar
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
