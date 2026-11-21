import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button';

export interface DoubleConfirmDialogProps {
  readonly isOpen: boolean;
  /** Título del primer paso, por ejemplo "Revisá los cambios". */
  readonly title: string;
  /** Resumen de lo que se va a modificar (primer paso). */
  readonly summary: ReactNode;
  /** Aviso del segundo paso: qué consecuencias tiene confirmar. */
  readonly warning: string;
  /** Texto del botón final, por ejemplo "Sí, guardar y notificar". */
  readonly confirmLabel: string;
  readonly isSubmitting?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

/**
 * Doble confirmación para cambios sensibles: primero se muestra el resumen del cambio y, recién
 * después de continuar, una segunda pantalla con el aviso y el botón que ejecuta la acción.
 */
export function DoubleConfirmDialog({
  isOpen,
  title,
  summary,
  warning,
  confirmLabel,
  isSubmitting = false,
  onCancel,
  onConfirm,
}: DoubleConfirmDialogProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) setStep(1);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    primaryRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, step, isSubmitting, onCancel]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-ink/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="double-confirm-title"
        className="w-full max-w-md rounded-card border border-brand-line bg-white p-6 shadow-xl"
      >
        <p className="text-xs font-bold uppercase tracking-wide text-brand-muted">
          Paso {step} de 2
        </p>

        {step === 1 ? (
          <>
            <h2 id="double-confirm-title" className="mt-1 font-heading text-lg font-bold text-brand-ink">
              {title}
            </h2>
            <div className="mt-3 text-sm text-brand-ink">{summary}</div>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancelar
              </Button>
              <Button ref={primaryRef} type="button" variant="secondary" onClick={() => setStep(2)}>
                Continuar
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2
              id="double-confirm-title"
              className="mt-1 flex items-center gap-2 font-heading text-lg font-bold text-brand-ink"
            >
              <AlertTriangle className="h-5 w-5 text-brand-warning" aria-hidden="true" />
              Confirmación final
            </h2>
            <p className="mt-3 rounded-lg border border-brand-warning-line bg-brand-warning-tint p-3 text-sm text-brand-warning-ink">
              {warning}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={isSubmitting}>
                Volver
              </Button>
              <Button
                ref={primaryRef}
                type="button"
                variant="danger"
                isLoading={isSubmitting}
                onClick={onConfirm}
              >
                {confirmLabel}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
