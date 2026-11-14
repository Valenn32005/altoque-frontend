import { useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import type { ReportStatus } from '../../types/reports';
import { REPORT_STATUS_LABELS } from '../../constants/reports';
import { Button } from '../ui/Button';

export interface AdminStatusActionButtonsProps {
  status: ReportStatus;
  onChangeStatus: (newStatus: 'REVISADO' | 'DESESTIMADO') => Promise<void>;
  isUpdating?: boolean;
  onReload?: () => void;
  error?: string | null;
}

export function AdminStatusActionButtons({
  status,
  onChangeStatus,
  isUpdating = false,
  onReload,
  error: externalError,
}: AdminStatusActionButtonsProps) {
  const [isConfirmingDismiss, setIsConfirmingDismiss] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [localProcessing, setLocalProcessing] = useState(false);

  const isBusy = isUpdating || localProcessing;
  const currentError = externalError || internalError;

  const handleUpdate = async (newStatus: 'REVISADO' | 'DESESTIMADO') => {
    setInternalError(null);
    setLocalProcessing(true);

    try {
      await onChangeStatus(newStatus);
      setIsConfirmingDismiss(false);
    } catch (err: unknown) {
      const is409 =
        (typeof err === 'object' && err !== null && 'status' in err && (err as { status: number }).status === 409) ||
        (err instanceof Error &&
          (err.message.includes('409') ||
            err.message.includes('procesado') ||
            err.message.includes('INVALID_STATUS_TRANSITION')));

      if (is409) {
        setInternalError('El reporte ya fue procesado.');
        onReload?.();
      } else {
        const msg = err instanceof Error ? err.message : 'Error al actualizar el estado.';
        setInternalError(msg);
      }
    } finally {
      setLocalProcessing(false);
    }
  };

  // Si el reporte ya fue revisado o desestimado, se muestra la insignia inmutable sin acciones
  if (status !== 'PENDIENTE') {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-brand-muted">Estado final:</span>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
            status === 'REVISADO'
              ? 'bg-brand-green-tint text-brand-green-dark border-brand-green/30'
              : 'bg-brand-ice text-brand-ink border-brand-line'
          }`}
        >
          {REPORT_STATUS_LABELS[status] || status}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {currentError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-brand-red/30 bg-brand-red-tint p-3 text-xs text-brand-red shadow-sm"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-brand-red flex-shrink-0" aria-hidden="true" />
            <span>{currentError}</span>
          </div>
          {onReload && (
            <button
              type="button"
              onClick={onReload}
              className="inline-flex items-center gap-1 font-semibold text-brand-red hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Recargar
            </button>
          )}
        </div>
      )}

      {isConfirmingDismiss ? (
        <div
          role="region"
          aria-label="Confirmación para desestimar reporte"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-warning-line bg-brand-warning-tint p-3"
        >
          <span className="text-xs font-medium text-brand-warning-ink">
            ¿Confirmás que deseás desestimar este reporte sin aplicar medidas?
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={isBusy}
              isLoading={isBusy}
              onClick={() => void handleUpdate('DESESTIMADO')}
              className="text-xs"
            >
              Confirmar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={() => setIsConfirmingDismiss(false)}
              className="text-xs border-brand-line text-brand-ink hover:bg-brand-ice"
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="brand"
            size="sm"
            disabled={isBusy}
            isLoading={isBusy}
            onClick={() => void handleUpdate('REVISADO')}
            className="gap-1.5 bg-brand-green-dark hover:bg-brand-green-dark text-xs sm:text-sm font-semibold"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Marcar como revisado
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => setIsConfirmingDismiss(true)}
            className="gap-1.5 border-brand-line text-brand-ink hover:bg-brand-red-tint hover:text-brand-red hover:border-brand-red/30 text-xs sm:text-sm font-semibold"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Desestimar
          </Button>
        </div>
      )}
    </div>
  );
}
