import { useEffect, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import { Button } from '../ui/Button';

export interface InitiateClaimDialogProps {
  readonly isOpen: boolean;
  readonly professionalName: string;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly onClose: () => void;
  readonly onSubmit: (reason: string) => Promise<void>;
}

export function InitiateClaimDialog({
  isOpen,
  professionalName,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: InitiateClaimDialogProps) {
  const [reason, setReason] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previouslyFocusedElementRef.current = document.activeElement as HTMLElement | null;
      setReason('');
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    } else if (previouslyFocusedElementRef.current) {
      previouslyFocusedElementRef.current.focus();
      previouslyFocusedElementRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    await onSubmit(reason.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-night/40 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg rounded-card bg-white p-6 shadow-xl border border-brand-line animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3">
          <h2 id="claim-dialog-title" className="font-heading text-xl font-bold text-brand-ink">
            Iniciar reclamo
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar modal"
            className="rounded-full p-1.5 text-brand-muted hover:bg-brand-ice hover:text-brand-muted transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-sm text-brand-muted">
          Contanos qué pasó con el trabajo de{' '}
          <span className="font-semibold text-brand-ink">{professionalName}</span>. El reclamo
          quedará asociado a esta solicitud.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label
                htmlFor="claim-description"
                className="block text-sm font-semibold text-brand-ink"
              >
                Descripción del problema
              </label>
              <span className="text-xs text-brand-muted">{reason.length}/500</span>
            </div>
            <textarea
              id="claim-description"
              ref={textareaRef}
              rows={4}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describí con detalle el motivo de tu disconformidad..."
              disabled={isSubmitting}
              className="w-full rounded-card border border-brand-line p-3 text-sm text-brand-ink placeholder:text-brand-muted focus:border-brand-green focus:outline-none focus:ring-1 focus:ring-brand-green disabled:bg-brand-ice"
            />
          </div>

          <div className="flex items-start gap-3 rounded-card bg-brand-ice p-3 text-xs text-brand-muted border border-brand-line">
            <Info className="h-4 w-4 text-brand-muted shrink-0 mt-0.5" />
            <p>
              No compartas el código. Mientras la disputa esté abierta, el trabajo no podrá marcarse
              como realizado.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-card border border-brand-red/30 bg-brand-red-tint p-3 text-xs font-medium text-brand-red"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-card px-5 py-2.5 text-sm font-semibold"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="brand"
              disabled={isSubmitting}
              className="rounded-card px-5 py-2.5 text-sm font-semibold"
            >
              {isSubmitting ? 'Enviando reclamo...' : 'Enviar reclamo'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
