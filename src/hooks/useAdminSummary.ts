import { useCallback, useEffect, useRef, useState } from 'react';
import { adminService } from '../services/adminService';
import type { AdminDashboardSummary } from '../types/admin';
import { useAuth } from './useAuth';
import { getAdminErrorMessage } from '../constants/reports';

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

  const fetchSummary = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await adminService.getSummary();
      if (!isMountedRef.current) {
        return;
      }
      setSummary(data);
    } catch (err: unknown) {
      if (!isMountedRef.current) {
        return;
      }

      const errorInfo = getAdminErrorMessage(err);
      if (errorInfo.isUnauthorized) {
        logout();
      }
      setError(errorInfo.message);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [logout]);

  useEffect(() => {
    isMountedRef.current = true;
    void fetchSummary();

    return () => {
      isMountedRef.current = false;
    };
  }, [fetchSummary]);

  return {
    summary,
    isLoading,
    error,
    retry: fetchSummary,
  };
}
