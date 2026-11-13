import { useCallback, useEffect, useRef, useState } from 'react';
import { adminService } from '../services/adminService';
import type { AdminDashboardSummary } from '../types/admin';
import { useAuth } from './useAuth';
import { getAdminErrorMessage } from '../constants/reports';

/** Intervalo de refresco automático de las métricas ("tiempo real"). */
export const ADMIN_SUMMARY_POLL_INTERVAL_MS = 30_000;

export interface UseAdminSummaryResult {
  summary: AdminDashboardSummary | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useAdminSummary(): UseAdminSummaryResult {
  const { logout } = useAuth();
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef<boolean>(true);

  const fetchSummary = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const data = await adminService.getSummary();
      if (!isMountedRef.current) {
        return;
      }
      setSummary(data);
      setError(null);
    } catch (err: unknown) {
      if (!isMountedRef.current) {
        return;
      }

      const errorInfo = getAdminErrorMessage(err);
      if (errorInfo.isUnauthorized) {
        logout();
      }
      // En refrescos silenciosos se conservan los últimos datos y no se muestra error.
      if (!silent) {
        setError(errorInfo.message);
      }
    } finally {
      if (isMountedRef.current && !silent) {
        setIsLoading(false);
      }
    }
  }, [logout]);

  useEffect(() => {
    isMountedRef.current = true;
    void fetchSummary();
    const intervalId = setInterval(() => {
      void fetchSummary(true);
    }, ADMIN_SUMMARY_POLL_INTERVAL_MS);

    return () => {
      isMountedRef.current = false;
      clearInterval(intervalId);
    };
  }, [fetchSummary]);

  return {
    summary,
    isLoading,
    error,
    retry: () => {
      void fetchSummary();
    },
  };
}
