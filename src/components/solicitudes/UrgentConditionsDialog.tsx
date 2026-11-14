/**
 * Diálogo de confirmación final de una solicitud urgente (US 37): reitera
 * las tarifas diferenciadas y el pago previo de la visita técnica. Sigue el
 * patrón de `CancelSolicitudDialog` (foco inicial, Escape, restauración de foco).
 */
import { useEffect, useRef } from 'react';
import { Button } from '../ui/Button';

export interface UrgentConditionsDialogProps {
  readonly isSubmitting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function UrgentConditionsDialog({
  isSubmitting,
  onCancel,
  onConfirm,
}: UrgentConditionsDialogProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();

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
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="urgent-conditions-title"
        aria-describedby="urgent-conditions-description"
        className="w-full max-w-md rounded-card border border-brand-line bg-white p-6 shadow-lg"
      >
        <h2 id="urgent-conditions-title" className="font-heading text-lg font-bold text-brand-ink">
          Confirmá tu solicitud urgente
        </h2>
        <div id="urgent-conditions-description" className="mt-2 space-y-2 text-sm text-brand-muted">
          <p>
            Vas a publicar una solicitud <strong>urgente</strong>: avisaremos de inmediato a los
            profesionales elegibles de tu zona.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Los trabajos urgentes tienen tarifas diferenciadas.</li>
            <li>La visita técnica se paga por adelantado.</li>
          </ul>
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={onConfirm}
            isLoading={isSubmitting}
          >
            {isSubmitting ? 'Publicando...' : 'Confirmar y publicar'}
          </Button>
        </div>
      </div>
    </div>
  );
}
