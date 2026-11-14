import { useEffect, useRef } from 'react';
import { Button } from '../../ui/Button';
import type { Credential } from '../../../types/professional';

export interface CredentialDeleteDialogProps {
  readonly credential: Credential | null;
  readonly isDeleting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function CredentialDeleteDialog({
  credential,
  isDeleting,
  onCancel,
  onConfirm,
}: CredentialDeleteDialogProps) {
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!credential) {
      return;
    }

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.getElementById('credential-delete-cancel')?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancelRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const prev = previouslyFocusedRef.current;
      if (prev?.isConnected) {
        prev.focus();
      }
    };
  }, [credential]);

  if (!credential) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="credential-delete-title"
        aria-describedby="credential-delete-description"
        className="w-full max-w-md rounded-card bg-white p-6 shadow-xl"
      >
        <h2
          id="credential-delete-title"
          className="font-heading text-xl font-bold text-brand-ink"
        >
          Eliminar certificación o matrícula
        </h2>
        <p id="credential-delete-description" className="mt-2 text-sm text-brand-muted">
          ¿Querés eliminar «{credential.title}»? Esta acción no se puede deshacer.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            id="credential-delete-cancel"
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={onConfirm}
            isLoading={isDeleting}
            disabled={isDeleting}
            className="bg-brand-danger hover:bg-brand-danger-ink focus:ring-brand-danger"
          >
            {isDeleting ? 'Eliminando...' : 'Eliminar'}
          </Button>
        </div>
      </div>
    </div>
  );
}
