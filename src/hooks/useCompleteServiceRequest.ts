/**
 * Hook de finalización de trabajos (US 11): Componente UI -> hook -> service.
 * Incluye anti-doble-envío para que un doble clic no dispare dos peticiones.
 */
import { useCallback, useRef, useState } from 'react';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import type {
  ProfessionalSolicitudUiError,
  ServiceCompletionResponse,
} from '../types/professionalSolicitud';

export type CompleteServiceStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface UseCompleteServiceRequestResult {
  readonly status: CompleteServiceStatus;
  readonly error: ProfessionalSolicitudUiError | null;
  readonly completion: ServiceCompletionResponse | null;
  /**
   * Devuelve la respuesta del backend o `null` si el envío falló o se ignoró
   * un segundo intento concurrente.
   */
  readonly complete: (
    requestId: number,
    confirmationCode: string,
  ) => Promise<ServiceCompletionResponse | null>;
  /** Limpia el estado para una nueva apertura del formulario. */
  readonly reset: () => void;
}

function toUiError(error: unknown): ProfessionalSolicitudUiError {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error
  ) {
    const candidate = error as {
      code: ProfessionalSolicitudUiError['code'];
      message: unknown;
      statusCode?: number;
    };
    if (typeof candidate.message === 'string' && candidate.message.length > 0) {
      return {
        code: candidate.code,
        message: candidate.message,
        statusCode: candidate.statusCode,
      };
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return { code: 'UNKNOWN', message: error.message };
  }

  return {
    code: 'UNKNOWN',
    message: 'Ocurrió un error inesperado al finalizar el trabajo.',
  };
}

export function useCompleteServiceRequest(): UseCompleteServiceRequestResult {
  const [status, setStatus] = useState<CompleteServiceStatus>('idle');
  const [error, setError] = useState<ProfessionalSolicitudUiError | null>(null);
  const [completion, setCompletion] =
    useState<ServiceCompletionResponse | null>(null);
  const isSubmittingRef = useRef(false);

  const reset = useCallback((): void => {
    if (isSubmittingRef.current) {
      return;
    }
    setStatus('idle');
    setError(null);
    setCompletion(null);
  }, []);

  const complete = useCallback(
    async (
      requestId: number,
      confirmationCode: string,
    ): Promise<ServiceCompletionResponse | null> => {
      if (isSubmittingRef.current) {
        return null;
      }

      isSubmittingRef.current = true;
      setStatus('submitting');
      setError(null);
      setCompletion(null);

      try {
        const result = await professionalSolicitudService.complete(
          requestId,
          confirmationCode,
        );
        setCompletion(result);
        setStatus('success');
        return result;
      } catch (cause: unknown) {
        setError(toUiError(cause));
        setStatus('error');
        return null;
      } finally {
        isSubmittingRef.current = false;
      }
    },
    [],
  );

  return { status, error, completion, complete, reset };
}
