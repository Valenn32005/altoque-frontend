import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '../ui/Button';
import { useCheckoutSubscription } from '../../hooks/useCheckoutSubscription';
import type { CancelRenewalResponse } from '../../types/subscription';

export interface CancelRenewalDialogProps {
  readonly endDate: string | null;
  readonly onClose: () => void;
  readonly onSuccess: (response: CancelRenewalResponse) => void;
}

/** Confirmación explícita de la baja de renovación (FR-012/FR-013). */
export function CancelRenewalDialog({ endDate, onClose, onSuccess }: CancelRenewalDialogProps) {
  const [confirmed, setConfirmed] = useState(false);
  const { cancelRenewal, isSubmitting, error } = useCheckoutSubscription();

  const confirm = async () => {
    const response = await cancelRenewal();
    if (response) onSuccess(response);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="cancel-title" className="w-full max-w-md rounded-card bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <h2 id="cancel-title" className="text-xl font-bold text-brand-ink">
            Cancelar renovación automática
          </h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="text-brand-muted hover:text-brand-ink">
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm text-brand-ink">
          Tus beneficios se mantienen hasta el final del período ya abonado
          {endDate ? ` (${endDate})` : ''}. No se realizarán nuevos cobros automáticos.
        </p>

        <label className="mt-5 flex items-start gap-3 text-sm text-brand-ink">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          <span>Confirmo que quiero cancelar la renovación automática.</span>
        </label>

        {error && (
          <p role="alert" className="mt-4 text-sm text-brand-danger" data-testid="cancel-error">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={isSubmitting}>
            Volver
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            isLoading={isSubmitting}
            disabled={!confirmed || isSubmitting}
            aria-disabled={!confirmed || isSubmitting}
            onClick={() => void confirm()}
          >
            Cancelar renovación
          </Button>
        </div>
      </div>
    </div>
  );
}
