import { useCallback, useEffect, useRef, useState } from 'react';
import { adminService, AdminApiError } from '../services/adminService';
import type { AdminReportDetail } from '../types/admin';
import { useAuth } from './useAuth';
import { getAdminErrorMessage } from '../constants/reports';

export interface UseAdminReportDetailResult {
  report: AdminReportDetail | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  updateStatus: (newStatus: 'REVISADO' | 'DESESTIMADO') => Promise<void>;
}

export function useAdminReportDetail(reportId: number): UseAdminReportDetailResult {
  const { logout } = useAuth();
  const [report, setReport] = useState<AdminReportDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const currentIdRef = useRef(reportId);
  currentIdRef.current = reportId;

  const fetchReport = useCallback(
    async (idToFetch: number) => {
      const requestId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const data = await adminService.getReport(idToFetch);

        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        setReport(data);
      } catch (err: unknown) {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        const is404 =
          (err instanceof AdminApiError && (err.code === 'NOT_FOUND' || err.status === 404)) ||
          (typeof err === 'object' && err !== null && 'status' in err && (err as { status: number }).status === 404);

        if (is404) {
          setError('Reporte no encontrado');
          setReport(null);
          return;
        }

        const errorInfo = getAdminErrorMessage(err);
        if (errorInfo.isUnauthorized) {
          logout();
        }
        setError(errorInfo.message);
        setReport(null);
      } finally {
        if (isMountedRef.current && requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      }
    },
    [logout],
  );

  useEffect(() => {
    isMountedRef.current = true;
    currentIdRef.current = reportId;
    void fetchReport(reportId);

    return () => {
      isMountedRef.current = false;
      requestIdRef.current++;
    };
  }, [reportId, fetchReport]);

  const refetch = useCallback(async () => {
    await fetchReport(currentIdRef.current);
  }, [fetchReport]);

  const updateStatus = useCallback(
    async (newStatus: 'REVISADO' | 'DESESTIMADO') => {
      const response = await adminService.updateReportStatus(currentIdRef.current, newStatus);
      setReport((prev) => (prev ? { ...prev, status: response.status } : null));
    },
    [],
  );

  return {
    report,
    isLoading,
    error,
    refetch,
    updateStatus,
  };
}
