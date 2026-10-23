/**
 * Hook de listado "Mis solicitudes" (US 17): carga con estado y recarga.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { solicitudService } from '../services/solicitudService';
import {
  ServiceRequestApiError,
  type ServiceRequest,
  type ServiceRequestUiError,
} from '../types/solicitud';

export type MisSolicitudesStatus = 'loading' | 'success' | 'error';

export interface UseMisSolicitudesResult {
  readonly status: MisSolicitudesStatus;
  readonly requests: readonly ServiceRequest[];
  readonly error: ServiceRequestUiError | null;
  readonly reload: () => void;
}

function toUiError(error: unknown): ServiceRequestUiError {
  if (error instanceof ServiceRequestApiError) {
    return { code: error.code, message: error.message, statusCode: error.statusCode };
  }
  return {
    code: 'UNKNOWN',
    message: 'Ocurrió un error inesperado al cargar tus solicitudes.',
  };
}

export function useMisSolicitudes(): UseMisSolicitudesResult {
  const [status, setStatus] = useState<MisSolicitudesStatus>('loading');
  const [requests, setRequests] = useState<readonly ServiceRequest[]>([]);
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
      const data = await solicitudService.listMy();
      if (!mounted.current) {
        return;
      }
      setRequests(data);
      setStatus('success');
    } catch (cause) {
      if (!mounted.current) {
        return;
      }
      setError(toUiError(cause));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(() => {
    void load();
  }, [load]);

  return { status, requests, error, reload };
}
