import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import {
  PROFESSIONAL_REQUESTS_PAGE_SIZE,
  professionalSolicitudService,
} from '../services/professionalSolicitudService';
import type { ProfessionalRequestFilters } from '../services/professionalSolicitudService';
import type {
  ProfessionalServiceRequestSummary,
  ProfessionalSolicitudUiError,
} from '../types/professionalSolicitud';
import {
  PROFESSIONAL_SOLICITUD_ERROR_MESSAGES,
  ProfessionalSolicitudApiError,
} from '../types/professionalSolicitud';

export type ProfessionalSolicitudesStatus =
  | 'loading'
  | 'success'
  | 'error'
  | 'unauthorized';

export interface UseProfessionalSolicitudesResult {
  readonly status: ProfessionalSolicitudesStatus;
  readonly requests: readonly ProfessionalServiceRequestSummary[];
  readonly error: ProfessionalSolicitudUiError | null;
  /** Página base 0 confirmada por la respuesta. */
  readonly page: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
  /** true mientras hay una request de página en curso. */
  readonly isLoading: boolean;
  readonly goToPage: (page: number) => void;
  /** Fuerza page=0 aunque la página vigente ya sea 0. */
  readonly goToFirstPage: () => void;
  /** Reintenta la página vigente. */
  readonly retry: () => void;
  /** Recarga la página vigente (usado al cambiar de escenario). */
  readonly refetch: () => void;
  readonly filters: ProfessionalRequestFilters;
  readonly applyFilters: (filters: ProfessionalRequestFilters) => void;
  readonly clearFilters: () => void;
}

function toUiError(error: unknown): ProfessionalSolicitudUiError {
  if (error instanceof ProfessionalSolicitudApiError) {
    return {
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return { code: 'UNKNOWN', message: error.message };
  }

  return {
    code: 'UNKNOWN',
    message: PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
  };
}

export function useProfessionalSolicitudes(
  initialFilters: ProfessionalRequestFilters = {},
): UseProfessionalSolicitudesResult {
  const { logout } = useAuth();

  const [status, setStatus] = useState<ProfessionalSolicitudesStatus>('loading');
  const [requests, setRequests] = useState<
    readonly ProfessionalServiceRequestSummary[]
  >([]);
  const [error, setError] = useState<ProfessionalSolicitudUiError | null>(null);
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState<ProfessionalRequestFilters>(initialFilters);

  const isMountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const currentPageRef = useRef(0);
  const totalPagesRef = useRef(0);
  const isLoadingRef = useRef(false);
  const hasHandledUnauthorizedRef = useRef(false);

  const fetchPage = useCallback(
    async (pageToFetch: number): Promise<void> => {
      if (hasHandledUnauthorizedRef.current) {
        return;
      }

      const requestId = ++requestIdRef.current;
      isLoadingRef.current = true;
      setIsLoading(true);
      setStatus('loading');
      setError(null);

      try {
        const response = Object.keys(filters).length > 0
          ? await professionalSolicitudService.list(pageToFetch, PROFESSIONAL_REQUESTS_PAGE_SIZE, filters)
          : await professionalSolicitudService.list(pageToFetch, PROFESSIONAL_REQUESTS_PAGE_SIZE);

        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        currentPageRef.current = response.page;
        totalPagesRef.current = response.totalPages;
        setRequests(response.content);
        setPage(response.page);
        setTotalElements(response.totalElements);
        setTotalPages(response.totalPages);
        setHasNext(response.hasNext);
        setStatus('success');
      } catch (caughtError: unknown) {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        if (
          caughtError instanceof ProfessionalSolicitudApiError &&
          caughtError.code === 'UNAUTHORIZED'
        ) {
          if (!hasHandledUnauthorizedRef.current) {
            hasHandledUnauthorizedRef.current = true;
            logout();
          }
          setRequests([]);
          setError(null);
          setStatus('unauthorized');
          return;
        }

        setError(toUiError(caughtError));
        setStatus('error');
      } finally {
        if (isMountedRef.current && requestIdRef.current === requestId) {
          isLoadingRef.current = false;
          setIsLoading(false);
        }
      }
    },
    [logout, filters],
  );

  useEffect(() => {
    isMountedRef.current = true;
    void fetchPage(0);

    return () => {
      isMountedRef.current = false;
    };
  }, [fetchPage]);

  const goToPage = useCallback(
    (targetPage: number): void => {
      if (hasHandledUnauthorizedRef.current) {
        return;
      }
      if (!Number.isInteger(targetPage) || targetPage < 0) {
        return;
      }
      if (totalPagesRef.current > 0 && targetPage >= totalPagesRef.current) {
        return;
      }
      if (targetPage === currentPageRef.current && isLoadingRef.current) {
        return;
      }

      void fetchPage(targetPage);
    },
    [fetchPage],
  );

  const goToFirstPage = useCallback((): void => {
    if (hasHandledUnauthorizedRef.current) {
      return;
    }
    void fetchPage(0);
  }, [fetchPage]);

  const retry = useCallback((): void => {
    if (hasHandledUnauthorizedRef.current) {
      return;
    }
    void fetchPage(currentPageRef.current);
  }, [fetchPage]);

  const refetch = useCallback((): void => {
    if (hasHandledUnauthorizedRef.current) {
      return;
    }
    void fetchPage(currentPageRef.current);
  }, [fetchPage]);

  const applyFilters = useCallback((next: ProfessionalRequestFilters) => {
    setFilters(next);
    currentPageRef.current = 0;
    setPage(0);
  }, []);
  const clearFilters = useCallback(() => applyFilters({}), [applyFilters]);

  return {
    status,
    requests,
    error,
    page,
    totalElements,
    totalPages,
    hasNext,
    isLoading,
    goToPage,
    goToFirstPage,
    retry,
    refetch,
    filters,
    applyFilters,
    clearFilters,
  };
}
