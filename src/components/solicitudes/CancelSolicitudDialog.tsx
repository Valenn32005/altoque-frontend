/**
 * Diálogo de baja de una solicitud activa (US 18): motivo predefinido
 * obligatorio (radio group de 5 opciones) y confirmación con aviso de que la
 * acción no se puede deshacer.
 */
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Button } from '../ui/Button';
import { CANCEL_REASON_OPTIONS, type ServiceRequestCancelReason } from '../../types/solicitud';

export interface CancelSolicitudDialogProps {
  readonly requestTitle: string;
  readonly isSubmitting: boolean;
  readonly apiError?: string | null;
  readonly onCancel: () => void;
  readonly onConfirm: (reason: ServiceRequestCancelReason, otherReason?: string) => Promise<void>;
}

export function CancelSolicitudDialog({
  requestTitle,
  isSubmitting,
  apiError,
  onCancel,
  onConfirm,
}: CancelSolicitudDialogProps) {
  const [selectedReason, setSelectedReason] = useState<ServiceRequestCancelReason | null>(null);
  const [otherReason, setOtherReason] = useState('');
  const [otherReasonError, setOtherReasonError] = useState<string | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const dialogCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogCardRef.current?.querySelector<HTMLInputElement>(
      'input[name="cancel-reason"]',
    )?.focus();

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

  const handleReasonChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSelectedReason(event.target.value as ServiceRequestCancelReason);
  };

  const handleConfirm = () => {
    if (selectedReason === null) {
      return;
    }
    if (selectedReason === 'OTHER' && !otherReason.trim()) {
      setOtherReasonError('Contanos el motivo para continuar.');
      return;
    }
    setOtherReasonError(null);
    if (selectedReason === 'OTHER') {
      void onConfirm(selectedReason, otherReason.trim());
    } else {
      void onConfirm(selectedReason);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogCardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-solicitud-title"
        className="w-full max-w-md rounded-card border border-brand-line bg-white p-6 shadow-lg"
      >
        <h2 id="cancel-solicitud-title" className="font-heading text-lg font-bold text-brand-ink">
          Cancelar solicitud
        </h2>
        <p className="mt-2 text-sm text-brand-muted">
          Se dará de baja la solicitud <span className="font-semibold">{requestTitle}</span>. Esta
          acción no se puede deshacer.
        </p>

        <p className="mt-4 text-sm font-semibold text-brand-ink" id="cancel-reason-legend">
          Contanos por qué la cancelás:
        </p>

        {apiError && (
          <div role="alert" className="mt-3">
            <div className="rounded-md border border-brand-red/30 bg-brand-red-tint px-3 py-2 text-sm font-medium text-brand-red">
              {apiError}
            </div>
          </div>
        )}

        <fieldset
          aria-labelledby="cancel-reason-legend"
          className="mt-3 space-y-2"
          disabled={isSubmitting}
        >
          <legend className="sr-only">Motivo de cancelación</legend>
          {CANCEL_REASON_OPTIONS.map((option, index) => (
            <label
              key={option.value}
              htmlFor={`cancel-reason-${index}`}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-brand-line px-3 py-2 text-sm transition-colors hover:bg-brand-ice"
            >
              <input
                id={`cancel-reason-${index}`}
                type="radio"
                name="cancel-reason"
                value={option.value}
                checked={selectedReason === option.value}
                className="h-4 w-4 cursor-pointer"
                disabled={isSubmitting}
                onChange={handleReasonChange}
              />
              {option.label}
            </label>
          ))}
        </fieldset>

        {selectedReason === 'OTHER' && (
          <div className="mt-3">
            <label htmlFor="cancel-other-reason" className="mb-1 block text-sm font-medium text-brand-ink">¿Cuál es el motivo?</label>
            <textarea id="cancel-other-reason" value={otherReason} maxLength={500} rows={3}
              disabled={isSubmitting} onChange={(event) => { setOtherReason(event.target.value); setOtherReasonError(null); }}
              className="w-full rounded-md border border-brand-line px-3 py-2 text-sm" />
            {otherReasonError && <p role="alert" className="mt-1 text-xs font-medium text-brand-red">{otherReasonError}</p>}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Volver
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleConfirm}
            isLoading={isSubmitting}
            disabled={selectedReason === null}
          >
            {isSubmitting ? 'Cancelando...' : 'Confirmar cancelación'}
          </Button>
        </div>
      </div>
    </div>
  );
}
