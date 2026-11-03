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
        <span className="text-xs font-semibold text-slate-500">Estado final:</span>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
            status === 'REVISADO'
              ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
              : 'bg-slate-100 text-slate-800 border-slate-200'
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
          className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0" aria-hidden="true" />
            <span>{currentError}</span>
          </div>
          {onReload && (
            <button
              type="button"
              onClick={onReload}
              className="inline-flex items-center gap-1 font-semibold text-red-900 hover:underline"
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
          className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3"
        >
          <span className="text-xs font-medium text-amber-900">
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
              className="text-xs border-slate-300 text-slate-700 hover:bg-slate-100"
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
            className="gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-xs sm:text-sm font-semibold"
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
            className="gap-1.5 border-slate-300 text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-300 text-xs sm:text-sm font-semibold"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Desestimar
          </Button>
        </div>
      )}
    </div>
  );
}
