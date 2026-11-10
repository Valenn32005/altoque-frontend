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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3">
          <h2 id="claim-dialog-title" className="font-heading text-xl font-bold text-slate-900">
            Iniciar reclamo
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar modal"
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-sm text-slate-600">
          Contanos qué pasó con el trabajo de{' '}
          <span className="font-semibold text-slate-900">{professionalName}</span>. El reclamo
          quedará asociado a esta solicitud.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label
                htmlFor="claim-description"
                className="block text-sm font-semibold text-slate-900"
              >
                Descripción del problema
              </label>
              <span className="text-xs text-slate-400">{reason.length}/500</span>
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
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 disabled:bg-slate-50"
            />
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 border border-slate-100">
            <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
            <p>
              No compartas el código. Mientras la disputa esté abierta, el trabajo no podrá marcarse
              como realizado.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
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
              className="rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="brand"
              disabled={isSubmitting}
              className="rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              {isSubmitting ? 'Enviando reclamo...' : 'Enviar reclamo'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
