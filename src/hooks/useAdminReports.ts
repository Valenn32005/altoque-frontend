import { useCallback, useEffect, useRef, useState } from 'react';
import { adminService } from '../services/adminService';
import type { AdminReportListItem } from '../types/admin';
import type { AdminReportsFilterStatus } from '../components/admin/AdminReportsFilter';
import { useAuth } from './useAuth';
import { getAdminErrorMessage } from '../constants/reports';

export const ADMIN_REPORTS_PAGE_SIZE = 10;

export interface UseAdminReportsResult {
  reports: AdminReportListItem[];
  totalElements: number;
  totalPages: number;
  page: number;
  setPage: (page: number) => void;
  status: AdminReportsFilterStatus;
  setStatus: (status: AdminReportsFilterStatus) => void;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useAdminReports(
  statusProp?: AdminReportsFilterStatus,
  pageProp?: number,
): UseAdminReportsResult {
  const { logout } = useAuth();

  const [internalStatus, setInternalStatus] = useState<AdminReportsFilterStatus>(
    statusProp ?? 'TODOS',
  );
  const [internalPage, setInternalPage] = useState<number>(pageProp ?? 0);

  const prevStatusPropRef = useRef<AdminReportsFilterStatus | undefined>(statusProp);

  // Status vigente: controlado por prop o interno
  const effectiveStatus = statusProp !== undefined ? statusProp : internalStatus;

  // Detección de cambio de filtro vía props para reiniciar página a 0
  const isStatusPropChanged =
    statusProp !== undefined &&
    prevStatusPropRef.current !== undefined &&
    prevStatusPropRef.current !== statusProp;

  let effectivePage = pageProp !== undefined ? pageProp : internalPage;
  if (isStatusPropChanged) {
    effectivePage = 0;
  }

  useEffect(() => {
    prevStatusPropRef.current = statusProp;
  }, [statusProp]);

  const [reports, setReports] = useState<AdminReportListItem[]>([]);
  const [totalElements, setTotalElements] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef<boolean>(true);
  const requestIdRef = useRef<number>(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      requestIdRef.current++;
    };
  }, []);

  const fetchReports = useCallback(
    async (statusToFetch: AdminReportsFilterStatus, pageToFetch: number) => {
      const requestId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const queryStatus = statusToFetch === 'TODOS' ? undefined : statusToFetch;
        const response = await adminService.getReports({
          status: queryStatus,
          page: pageToFetch,
          size: ADMIN_REPORTS_PAGE_SIZE,
        });

        // Descartar respuestas si el componente se desmontó o si hubo una petición más reciente
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        setReports(response.content);
        setTotalElements(response.totalElements);
        setTotalPages(response.totalPages);
      } catch (err: unknown) {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        const errorInfo = getAdminErrorMessage(err);
        if (errorInfo.isUnauthorized) {
          logout();
        }
        setError(errorInfo.message);
      } finally {
        if (isMountedRef.current && requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      }
    },
    [logout],
  );

  useEffect(() => {
    void fetchReports(effectiveStatus, effectivePage);

    return () => {
      // Invalida respuestas pendientes cuando cambian los filtros o la página
      requestIdRef.current++;
    };
  }, [fetchReports, effectiveStatus, effectivePage]);

  const handleSetStatus = useCallback((newStatus: AdminReportsFilterStatus) => {
    setInternalStatus(newStatus);
    setInternalPage(0);
  }, []);

  const handleSetPage = useCallback((newPage: number) => {
    setInternalPage(newPage);
  }, []);

  const handleRetry = useCallback(() => {
    void fetchReports(effectiveStatus, effectivePage);
  }, [fetchReports, effectiveStatus, effectivePage]);

  return {
    reports,
    totalElements,
    totalPages,
    page: effectivePage,
    setPage: handleSetPage,
    status: effectiveStatus,
    setStatus: handleSetStatus,
    isLoading,
    error,
    retry: handleRetry,
  };
}
