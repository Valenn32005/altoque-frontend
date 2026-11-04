import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { quotationService } from '../services/quotationService';
import type { RecentClientQuotation } from '../types/quotation';
import { isSessionExpiredError } from '../utils/profileErrorMessages';

export interface UseRecentClientQuotationsOptions {
  readonly limit?: number;
}

export interface UseRecentClientQuotationsResult {
  readonly quotations: readonly RecentClientQuotation[];
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refetch: () => Promise<void>;
}

export function useRecentClientQuotations(
  options: UseRecentClientQuotationsOptions = {},
): UseRecentClientQuotationsResult {
  const { limit = 3 } = options;
  const { user, isAuthenticated, logout } = useAuth();
  const isClient = isAuthenticated && user?.role === 'CLIENT';

  const [quotations, setQuotations] = useState<readonly RecentClientQuotation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef<boolean>(true);

  const fetchQuotations = useCallback(async () => {
    if (!isClient) {
      if (isMountedRef.current) {
        setQuotations([]);
        setIsLoading(false);
        setError(null);
      }
      return;
    }

    if (isMountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const data = await quotationService.getRecentClientQuotations(limit);
      if (isMountedRef.current) {
        setQuotations(data);
      }
    } catch (err: unknown) {
      if (!isMountedRef.current) {
        return;
      }

      if (isSessionExpiredError(err)) {
        logout();
        setError('Tu sesión expiró. Por favor, volvé a iniciar sesión.');
      } else if (err instanceof Error && err.message.trim().length > 0) {
        setError(err.message);
      } else {
        setError('Ocurrió un error al cargar las cotizaciones recientes.');
      }
      setQuotations([]);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [isClient, limit, logout]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchQuotations();

    return () => {
      isMountedRef.current = false;
    };
  }, [fetchQuotations]);

  const refetch = useCallback(async () => {
    await fetchQuotations();
  }, [fetchQuotations]);

  return {
    quotations,
    isLoading,
    error,
    refetch,
  };
}
