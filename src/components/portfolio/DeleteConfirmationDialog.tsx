import { useEffect, useRef } from 'react';
import { Button } from '../ui/Button';

export type PortfolioDeletionTarget =
  | { readonly kind: 'work'; readonly workTitle: string | null }
  | {
      readonly kind: 'photo';
      readonly workTitle: string | null;
      readonly photoPosition: number;
    };

export interface DeleteConfirmationDialogProps {
  readonly target: PortfolioDeletionTarget;
  readonly isDeleting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function DeleteConfirmationDialog({
  target,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmationDialogProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.getElementById('delete-portfolio-cancel')?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancelRef.current();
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
  }, []);

  const workTitle = target.workTitle?.trim() || null;
  const isWork = target.kind === 'work';
  const heading = isWork ? 'Eliminar trabajo' : 'Eliminar foto';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        aria-labelledby="delete-portfolio-item-title"
        className="w-full max-w-md rounded-card bg-white p-6 shadow-xl"
      >
        <h2
          id="delete-portfolio-item-title"
          className="font-heading text-xl font-bold text-brand-ink"
        >
          {heading}
        </h2>
        <p className="mt-3 text-sm text-brand-muted">
          {isWork ? (
            <>
              ¿Eliminar{' '}
              <span className="font-semibold text-brand-ink">
                {workTitle ?? 'este trabajo'}
              </span>
              ? También se eliminarán todas sus fotos. Esta acción no se puede deshacer.
            </>
          ) : (
            <>
              ¿Eliminar la foto {target.photoPosition} del trabajo{' '}
              <span className="font-semibold text-brand-ink">
                {workTitle ?? 'sin título'}
              </span>
              ? Esta acción no se puede deshacer.
            </>
          )}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            id="delete-portfolio-cancel"
            type="button"
            variant="outline"
            onClick={onCancel}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isDeleting}
            aria-busy={isDeleting}
            onClick={onConfirm}
          >
            Eliminar
          </Button>
        </div>
      </div>
    </div>
  );
}
