/**
 * Hook de publicación de solicitudes (US 5): Componente UI -> hook -> service.
 * State machine simple con protección contra doble envío (patrón de
 * useMyPortfolio/useTradesCatalog).
 */
import { useCallback, useRef, useState } from 'react';
import { solicitudService } from '../services/solicitudService';
import { ServiceRequestApiError, type CreateServiceRequestRequest, type CreateServiceRequestResponse, type ServiceRequestUiError } from '../types/solicitud';

export type CreateSolicitudStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface UseCreateSolicitudResult {
  readonly status: CreateSolicitudStatus;
  readonly error: ServiceRequestUiError | null;
  readonly created: CreateServiceRequestResponse | null;
  /** Devuelve true si la solicitud se publicó correctamente. */
  readonly create: (input: CreateServiceRequestRequest) => Promise<boolean>;
  readonly reset: () => void;
}

function toUiError(error: unknown): ServiceRequestUiError {
  if (error instanceof ServiceRequestApiError) {
    return {
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  return {
    code: 'UNKNOWN',
    message: 'Ocurrió un error inesperado.',
  };
}

export function useCreateSolicitud(): UseCreateSolicitudResult {
  const [status, setStatus] = useState<CreateSolicitudStatus>('idle');
  const [error, setError] = useState<ServiceRequestUiError | null>(null);
  const [created, setCreated] = useState<CreateServiceRequestResponse | null>(null);
  const isSubmittingRef = useRef(false);

  const create = useCallback(async (input: CreateServiceRequestRequest): Promise<boolean> => {
    if (isSubmittingRef.current) {
      return false;
    }

    isSubmittingRef.current = true;
    setStatus('submitting');
    setError(null);

    try {
      const serviceRequest = await solicitudService.create(input);
      setCreated(serviceRequest);
      setStatus('success');
      return true;
    } catch (cause) {
      setError(toUiError(cause));
      setStatus('error');
      return false;
    } finally {
      isSubmittingRef.current = false;
    }
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
    setCreated(null);
    isSubmittingRef.current = false;
  }, []);

  return { status, error, created, create, reset };
}
