import { useEffect, useRef } from 'react';
import { Button } from '../ui/Button';

export interface CancelQuotationDialogProps {
  /** Título de la solicitud a la que pertenece la cotización. */
  readonly requestTitle: string;
  readonly isSubmitting: boolean;
  readonly apiError?: string | null;
  /** Cierra el diálogo sin cancelar. */
  readonly onClose: () => void;
  readonly onConfirm: () => void;
}

/**
 * Confirmación para cancelar una cotización enviada. La cotización cancelada no se puede
 * recuperar: el cliente deja de verla, pero el profesional puede enviar una nueva para la misma
 * solicitud mientras siga abierta.
 */
export function CancelQuotationDialog({
  requestTitle,
  isSubmitting,
  apiError,
  onClose,
  onConfirm,
}: CancelQuotationDialogProps) {
  const keepButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    keepButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const previous = previouslyFocusedRef.current;
      if (previous?.isConnected) {
        previous.focus();
      }
    };
  }, [isSubmitting, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-night/50 p-4"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-quotation-title"
        aria-describedby="cancel-quotation-description"
        className="w-full max-w-md rounded-card bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="cancel-quotation-title" className="font-heading text-lg font-bold text-brand-ink">
          Cancelar cotización
        </h2>
        <p id="cancel-quotation-description" className="mt-2 text-sm text-brand-muted">
          Vas a cancelar tu cotización para «{requestTitle}». El cliente dejará de verla. Podés
          enviar una cotización nueva para esta solicitud mientras siga abierta.
        </p>

        {apiError && (
          <p role="alert" className="mt-3 rounded-lg bg-brand-red-tint p-3 text-sm font-medium text-brand-red">
            {apiError}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={keepButtonRef}
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-md border border-brand-line px-4 py-2 text-sm font-medium text-brand-ink transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-50"
          >
            Volver
          </button>
          <Button variant="danger" onClick={onConfirm} isLoading={isSubmitting}>
            Cancelar cotización
          </Button>
        </div>
      </div>
    </div>
  );
}
