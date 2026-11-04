/**
 * Hook de baja de solicitudes activas (US 18): Componente UI -> hook ->
 * service. Anti-doble-envío como el resto de los hooks del módulo.
 */
import { useCallback, useRef, useState } from 'react';
import { solicitudService } from '../services/solicitudService';
import {
  ServiceRequestApiError,
  type ServiceRequest,
  type ServiceRequestCancelReason,
  type ServiceRequestUiError,
} from '../types/solicitud';

export type CancelSolicitudStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface UseCancelSolicitudResult {
  readonly status: CancelSolicitudStatus;
  readonly error: ServiceRequestUiError | null;
  readonly cancelled: ServiceRequest | null;
  /** Devuelve true si la baja se confirmó correctamente. */
  readonly cancel: (requestId: number, reason: ServiceRequestCancelReason, otherReason?: string) => Promise<boolean>;
}

function toUiError(error: unknown): ServiceRequestUiError {
  if (error instanceof ServiceRequestApiError) {
    return { code: error.code, message: error.message, statusCode: error.statusCode };
  }
  return {
    code: 'UNKNOWN',
    message: 'Ocurrió un error inesperado.',
  };
}

export function useCancelSolicitud(): UseCancelSolicitudResult {
  const [status, setStatus] = useState<CancelSolicitudStatus>('idle');
  const [error, setError] = useState<ServiceRequestUiError | null>(null);
  const [cancelled, setCancelled] = useState<ServiceRequest | null>(null);
  const isSubmittingRef = useRef(false);

  const cancel = useCallback(
    async (requestId: number, reason: ServiceRequestCancelReason, otherReason?: string): Promise<boolean> => {
      if (isSubmittingRef.current) {
        return false;
      }

      isSubmittingRef.current = true;
      setStatus('submitting');
      setError(null);

      try {
        const result = otherReason === undefined
          ? await solicitudService.cancel(requestId, reason)
          : await solicitudService.cancel(requestId, reason, otherReason);
        setCancelled(result);
        setStatus('success');
        return true;
      } catch (cause) {
        setError(toUiError(cause));
        setStatus('error');
        return false;
      } finally {
        isSubmittingRef.current = false;
      }
    },
    [],
  );

  return { status, error, cancelled, cancel };
}
