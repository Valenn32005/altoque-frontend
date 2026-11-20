import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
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

/**
 * El resumen y la sección de urgentes montan este hook a la vez: compartimos
 * datos y petición en vuelo para no pedir dos veces lo mismo.
 */
let sharedRequests: readonly ProfessionalServiceRequestSummary[] = [];
let sharedTotal = 0;
let sharedLoad: Promise<void> | null = null;
let sharedLoaded = false;
const sharedListeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  sharedListeners.add(listener);
  return () => {
    sharedListeners.delete(listener);
  };
}

function getSnapshot(): readonly ProfessionalServiceRequestSummary[] {
  return sharedRequests;
}

function publish(
  requests: readonly ProfessionalServiceRequestSummary[],
  total: number,
): void {
  sharedRequests = requests;
  sharedTotal = total;
  sharedListeners.forEach((listener) => listener());
}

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
  const requests = useSyncExternalStore(subscribe, getSnapshot);
  const [totalElements, setTotalElements] = useState(sharedTotal);
  const [isLoading, setIsLoading] = useState(!sharedLoaded);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const fetchRequests = useCallback(async (force: boolean) => {
    if (!force && sharedLoaded) {
      if (mounted.current) {
        setIsLoading(false);
      }
      return;
    }
    if (!sharedLoad) {
      sharedLoad = professionalSolicitudService
        .list(0, URGENT_REQUESTS_PAGE_SIZE, { urgentOnly: true })
        .then((page) => {
          const urgent = page.content
            .filter((request) => request.isUrgent === true)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          sharedLoaded = true;
          publish(urgent, page.totalElements);
        })
        .finally(() => {
          sharedLoad = null;
        });
    }
    try {
      await sharedLoad;
      if (mounted.current) {
        setTotalElements(sharedTotal);
        setError(null);
        setIsLoading(false);
      }
    } catch (cause) {
      if (mounted.current) {
        setError(
          cause instanceof ProfessionalSolicitudApiError
            ? cause.message
            : PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
        );
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchRequests(false);
  }, [fetchRequests]);

  const refetch = useCallback(() => fetchRequests(true), [fetchRequests]);

  return { requests, totalElements, isLoading, error, refetch };
}

/** Limpia el store del módulo entre tests. */
export function resetUrgentSolicitudesForTests(): void {
  sharedRequests = [];
  sharedTotal = 0;
  sharedLoad = null;
  sharedLoaded = false;
  sharedListeners.clear();
}
