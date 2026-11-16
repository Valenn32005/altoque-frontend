import { useCallback, useEffect, useRef, useState } from 'react';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import type { ProfessionalServiceRequestSummary } from '../types/professionalSolicitud';
import {
  PROFESSIONAL_SOLICITUD_ERROR_MESSAGES,
  ProfessionalSolicitudApiError,
} from '../types/professionalSolicitud';

/** 3 tarjetas visibles (+1 de vista previa para la celda "+N"). */
export const URGENT_VISIBLE_COUNT = 3;
/**
 * Se piden más de las visibles: la sección oculta las ya cotizadas por el
 * profesional y necesita candidatas de reemplazo.
 */
export const URGENT_REQUESTS_PAGE_SIZE = 20;

export interface UseUrgentSolicitudesResult {
  readonly requests: readonly ProfessionalServiceRequestSummary[];
  /** Total de solicitudes urgentes disponibles (no solo las cargadas). */
  readonly totalElements: number;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refetch: () => Promise<void>;
}

/** US 37: solicitudes urgentes visibles para el profesional autenticado. */
export function useUrgentSolicitudes(): UseUrgentSolicitudesResult {
  const [requests, setRequests] = useState<readonly ProfessionalServiceRequestSummary[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const page = await professionalSolicitudService.list(0, URGENT_REQUESTS_PAGE_SIZE, {
        urgentOnly: true,
      });
      if (isMountedRef.current) {
        // Las más recientes primero.
        setRequests(
          page.content
            .filter((request) => request.isUrgent === true)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        );
        setTotalElements(page.totalElements);
      }
    } catch (cause) {
      if (isMountedRef.current) {
        setError(
          cause instanceof ProfessionalSolicitudApiError
            ? cause.message
            : PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void refetch();
    return () => {
      isMountedRef.current = false;
    };
  }, [refetch]);

  return { requests, totalElements, isLoading, error, refetch };
}
