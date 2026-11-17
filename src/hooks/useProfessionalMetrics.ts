import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SUBSCRIPTION_ERROR_MESSAGES,
  subscriptionService,
} from '../services/subscriptionService';
import {
  getSubscriptionErrorMessage,
  isPlanUpgradeRequiredError,
} from '../utils/subscriptionErrorMessages';
import type { ProfessionalMetricsResponse } from '../types/subscription';

export interface UseProfessionalMetricsResult {
  metrics: ProfessionalMetricsResponse | null;
  isLoading: boolean;
  error: string | null;
  isLocked: boolean;
  retry: () => void;
}

/** Métricas de mercado con estado de bloqueo por plan. */
export function useProfessionalMetrics(): UseProfessionalMetricsResult {
  const [metrics, setMetrics] = useState<ProfessionalMetricsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const isMountedRef = useRef(true);

  const fetchMetrics = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setIsLocked(false);
    try {
      const data = await subscriptionService.getMyMetrics();
      if (isMountedRef.current) setMetrics(data);
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      if (isPlanUpgradeRequiredError(err)) {
        setIsLocked(true);
      } else {
        setError(getSubscriptionErrorMessage(err, SUBSCRIPTION_ERROR_MESSAGES.METRICS));
      }
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void fetchMetrics();
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchMetrics]);

  return { metrics, isLoading, error, isLocked, retry: fetchMetrics };
}
