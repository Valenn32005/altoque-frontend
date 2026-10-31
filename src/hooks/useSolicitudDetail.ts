/**
 * Hook de detalle de una solicitud propia (US 17): usado por la pantalla de
 * edición para cargar los valores actuales.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { solicitudService } from '../services/solicitudService';
import {
  ServiceRequestApiError,
  type ServiceRequest,
  type ServiceRequestUiError,
} from '../types/solicitud';

export type SolicitudDetailStatus = 'loading' | 'success' | 'error';

export interface UseSolicitudDetailResult {
  readonly status: SolicitudDetailStatus;
  readonly solicitud: ServiceRequest | null;
  readonly error: ServiceRequestUiError | null;
}

function toUiError(error: unknown): ServiceRequestUiError {
  if (error instanceof ServiceRequestApiError) {
    return { code: error.code, message: error.message, statusCode: error.statusCode };
  }
  return {
    code: 'UNKNOWN',
    message: 'Ocurrió un error inesperado al cargar la solicitud.',
  };
}

export function useSolicitudDetail(
  requestId: number,
  refreshKey = 0,
): UseSolicitudDetailResult {
  const [status, setStatus] = useState<SolicitudDetailStatus>('loading');
  const [solicitud, setSolicitud] = useState<ServiceRequest | null>(null);
  const [error, setError] = useState<ServiceRequestUiError | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    setStatus('loading');
    setError(null);

    try {
      const data = await solicitudService.getMy(requestId);
      if (!mounted.current) {
        return;
      }
      setSolicitud(data);
      setStatus('success');
    } catch (cause) {
      if (!mounted.current) {
        return;
      }
      setError(toUiError(cause));
      setStatus('error');
    }
  }, [requestId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  return { status, solicitud, error };
}
