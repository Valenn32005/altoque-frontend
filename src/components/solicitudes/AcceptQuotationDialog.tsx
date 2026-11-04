/**
 * Modal de confirmación final de la contratación (US 9): resumen profesional,
 * monto y aviso de que las demás cotizaciones serán rechazadas. Confirmar
 * ejecuta la operación; Cancelar regresa sin efectos.
 */
import { useEffect, useRef } from 'react';
import { Button } from '../ui/Button';

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
});
export interface AcceptQuotationDialogProps {
  /** Nombre del profesional cuya cotización se va a aceptar. */
  readonly professionalName: string;
  /** Monto de la cotización a aceptar. */
  readonly amount: number;
  /** Cantidad de cotizaciones restantes que serán rechazadas. */
  readonly remainingQuotations: number;
  readonly isSubmitting: boolean;
  readonly apiError?: string | null;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function AcceptQuotationDialog({
  professionalName,
  amount,
  remainingQuotations,
  isSubmitting,
  apiError,
  onCancel,
  onConfirm,
}: AcceptQuotationDialogProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!isSubmitting) {
          onCancel();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const previousElement = previouslyFocusedRef.current;
      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, [isSubmitting, onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="accept-quotation-title"
        data-testid="accept-quotation-dialog"
        className="w-full max-w-md rounded-card border border-brand-line bg-white p-6 shadow-lg"
      >
        <h2
          id="accept-quotation-title"
          className="font-heading text-lg font-bold text-brand-ink"
        >
          Confirmar contratación
        </h2>

        <dl className="mt-4 rounded-mark border border-brand-line bg-brand-ice/50 p-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="font-medium text-slate-600">Profesional</dt>
            <dd data-testid="accept-quotation-professional" className="font-semibold text-slate-900">
              {professionalName}
            </dd>
          </div>
          <div className="mt-2 flex justify-between gap-4">
            <dt className="font-medium text-slate-600">Monto</dt>
            <dd data-testid="accept-quotation-amount" className="font-semibold text-slate-900">
              {currencyFormatter.format(amount)}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-sm text-slate-600">
          Al confirmar, el resto de las cotizaciones{' '}
          <span className="font-semibold">
            ({remainingQuotations})
          </span>{' '}
          pasarán a <span className="font-semibold">Rechazadas</span> y no es posible deshacer la
          operación. Luego vas a poder conversar con el profesional por el chat interno.
        </p>

        {apiError && (
          <div role="alert" className="mt-3">
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
              {apiError}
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
            onClick={onConfirm}
            isLoading={isSubmitting}
            autoFocus
          >
            {isSubmitting ? 'Confirmando...' : 'Confirmar contratación'}
          </Button>
        </div>
      </div>
    </div>
  );
}
