/**
 * Diálogo de contratación y pago (US 13): resumen de la cotización, medio de pago
 * de la pasarela SIMULADA (entorno de pruebas, sin datos de tarjeta) y aviso de
 * que las demás cotizaciones pasarán a rechazadas. Confirmar ejecuta el pago;
 * Cancelar vuelve sin efectos. El monto viene siempre de la cotización del servidor.
 * Pantalla de cliente: verde de marca, sin azul.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import {
  PAYMENT_METHOD_OPTIONS,
  shouldReuseIdempotencyKey,
  type PaymentMethodCode,
  type PaymentUiError,
} from '../../types/payment';
import { formatCurrency } from '../../utils/paymentFormat';

export interface AcceptAndPayDialogProps {
  /** Título del servicio solicitado. */
  readonly serviceTitle?: string | null;
  /** Nombre del profesional cuya cotización se contrata. */
  readonly professionalName: string;
  /** Monto de la cotización (informado por el servidor; nunca editable ni enviado). */
  readonly amount: number;
  /** Cantidad de cotizaciones restantes que pasarán a rechazadas. */
  readonly remainingQuotations: number;
  readonly isSubmitting: boolean;
  readonly error?: PaymentUiError | null;
  readonly onCancel: () => void;
  readonly onConfirm: (paymentMethodCode: PaymentMethodCode) => void;
  /** Se ofrece cuando la cotización o la solicitud ya no están disponibles (QUOTATION_CONFLICT). */
  readonly onRefresh?: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AcceptAndPayDialog({
  serviceTitle,
  professionalName,
  amount,
  remainingQuotations,
  isSubmitting,
  error = null,
  onCancel,
  onConfirm,
  onRefresh,
}: AcceptAndPayDialogProps) {
  const [method, setMethod] = useState<PaymentMethodCode>('APRO');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.querySelector<HTMLElement>('input[type="radio"]:checked')?.focus();

    return () => {
      const previousElement = previouslyFocusedRef.current;
      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!isSubmitting) {
          onCancel();
        }
        return;
      }

      if (event.key !== 'Tab' || dialogRef.current === null) {
        return;
      }

      // Atrapa el foco dentro del diálogo.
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
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onCancel]);

  const retriesWithSameKey = error !== null && shouldReuseIdempotencyKey(error);
  const confirmLabel = isSubmitting
    ? 'Procesando pago...'
    : retriesWithSameKey
      ? 'Reintentar'
      : 'Aceptar y pagar';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        data-testid="accept-and-pay-dialog"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-card border border-brand-line bg-white p-6 shadow-lg"
      >
        <h2 id={titleId} className="font-heading text-lg font-bold text-brand-ink">
          Contratar y pagar
        </h2>

        <div className="mt-3">
          <Alert variant="warning" title="Entorno de pruebas">
            <span data-testid="test-environment-notice">
              Entorno de pruebas — No se requieren datos reales de tarjeta ni se realiza ningún
              cobro monetario efectivo.
            </span>
          </Alert>
        </div>

        <dl className="mt-4 rounded-mark border border-brand-line bg-brand-ice/50 p-4 text-sm">
          {serviceTitle ? (
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-slate-600">Servicio</dt>
              <dd data-testid="accept-and-pay-service" className="text-right font-semibold text-slate-900">
                {serviceTitle}
              </dd>
            </div>
          ) : null}
          <div className={`flex justify-between gap-4 ${serviceTitle ? 'mt-2' : ''}`}>
            <dt className="font-medium text-slate-600">Profesional</dt>
            <dd data-testid="accept-and-pay-professional" className="font-semibold text-slate-900">
              {professionalName}
            </dd>
          </div>
          <div className="mt-2 flex justify-between gap-4">
            <dt className="font-medium text-slate-600">Monto a pagar</dt>
            <dd data-testid="accept-and-pay-amount" className="font-semibold text-slate-900">
              {formatCurrency(amount)}
            </dd>
          </div>
        </dl>

        <fieldset className="mt-4" disabled={isSubmitting}>
          <legend className="text-sm font-semibold text-brand-ink">Medio de pago</legend>
          <div className="mt-2 space-y-2">
            {PAYMENT_METHOD_OPTIONS.map((option) => {
              const selected = method === option.code;
              return (
                <label
                  key={option.code}
                  className={`flex cursor-pointer items-start gap-3 rounded-mark border p-3 text-sm transition ${
                    selected
                      ? 'border-brand-green bg-brand-green-tint'
                      : 'border-brand-line bg-white hover:bg-brand-ice'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={option.code}
                    checked={selected}
                    onChange={() => setMethod(option.code)}
                    className="mt-0.5 h-4 w-4 accent-brand-green"
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">{option.label}</span>
                    <span className="block text-xs text-slate-600">{option.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <p id={descriptionId} className="mt-4 text-sm text-slate-600">
          Al confirmar, los fondos quedan retenidos por AlToque, el resto de las cotizaciones{' '}
          <span className="font-semibold">({remainingQuotations})</span> pasarán a{' '}
          <span className="font-semibold">Rechazadas</span> y no es posible deshacer la operación.
          Luego vas a poder conversar con el profesional por el chat interno.
        </p>

        {error !== null && (
          <div role="alert" data-testid="accept-and-pay-error" className="mt-3">
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
              {error.message}
              {error.code === 'QUOTATION_CONFLICT' && onRefresh ? (
                <button
                  type="button"
                  onClick={onRefresh}
                  className="ml-3 font-semibold text-brand-green-dark underline"
                >
                  Actualizar pantalla
                </button>
              ) : null}
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="brand"
            onClick={() => onConfirm(method)}
            isLoading={isSubmitting}
            disabled={error?.code === 'QUOTATION_CONFLICT'}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
