/**
 * Hook de edición de solicitudes activas (US 17): Componente UI -> hook ->
 * service. Anti-doble-envío como useCreateSolicitud.
 */
import { useCallback, useRef, useState } from 'react';
import { solicitudService } from '../services/solicitudService';
import {
  ServiceRequestApiError,
  type ServiceRequest,
  type ServiceRequestUiError,
  type UpdateServiceRequestRequest,
} from '../types/solicitud';

export type UpdateSolicitudStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface UseUpdateSolicitudResult {
  readonly status: UpdateSolicitudStatus;
  readonly error: ServiceRequestUiError | null;
  readonly updated: ServiceRequest | null;
  /** Devuelve true si la edición se guardó correctamente. */
  readonly update: (
    requestId: number,
    input: UpdateServiceRequestRequest,
  ) => Promise<boolean>;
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

export function useUpdateSolicitud(): UseUpdateSolicitudResult {
  const [status, setStatus] = useState<UpdateSolicitudStatus>('idle');
  const [error, setError] = useState<ServiceRequestUiError | null>(null);
  const [updated, setUpdated] = useState<ServiceRequest | null>(null);
  const isSubmittingRef = useRef(false);

  const update = useCallback(
    async (requestId: number, input: UpdateServiceRequestRequest): Promise<boolean> => {
      if (isSubmittingRef.current) {
        return false;
      }

      isSubmittingRef.current = true;
      setStatus('submitting');
      setError(null);

      try {
        const result = await solicitudService.update(requestId, input);
        setUpdated(result);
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

  return { status, error, updated, update };
}
