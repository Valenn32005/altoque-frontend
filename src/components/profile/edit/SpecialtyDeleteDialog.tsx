import { useEffect, useRef } from 'react';
import { Button } from '../../ui/Button';
import type { Specialty } from '../../../types/professional';

export interface SpecialtyDeleteDialogProps {
  readonly specialty: Specialty;
  readonly isDeleting?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function SpecialtyDeleteDialog({
  specialty,
  isDeleting = false,
  onCancel,
  onConfirm,
}: SpecialtyDeleteDialogProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.getElementById('delete-specialty-cancel')?.focus();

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-specialty-title"
        className="w-full max-w-md rounded-card bg-white p-6 shadow-xl"
      >
        <h2
          id="delete-specialty-title"
          className="font-heading text-xl font-bold text-brand-ink"
        >
          Quitar especialidad
        </h2>
        <p className="mt-3 text-sm text-brand-muted">
          ¿Estás seguro de quitar la especialidad{' '}
          <span className="font-semibold text-brand-ink">{specialty.name}</span>? Al no contar con
          catálogo público de especialidades, no podrás volver a agregarla desde la plataforma.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            id="delete-specialty-cancel"
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isDeleting}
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
            Quitar especialidad
          </Button>
        </div>
      </div>
    </div>
  );
}
