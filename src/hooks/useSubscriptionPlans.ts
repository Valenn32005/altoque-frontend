import { useCallback, useEffect, useRef, useState } from 'react';
import { subscriptionService } from '../services/subscriptionService';
import { getSubscriptionErrorMessage } from '../utils/subscriptionErrorMessages';
import { SUBSCRIPTION_ERROR_MESSAGES } from '../services/subscriptionService';
import type { SubscriptionPlan } from '../types/subscription';

export interface UseSubscriptionPlansResult {
  plans: SubscriptionPlan[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

/** Catálogo de planes: una sola petición por pantalla montada. */
export function useSubscriptionPlans(): UseSubscriptionPlansResult {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  const fetchPlans = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await subscriptionService.getPlans();
      if (isMountedRef.current) setPlans(data);
    } catch (err: unknown) {
      if (isMountedRef.current) {
        setError(getSubscriptionErrorMessage(err, SUBSCRIPTION_ERROR_MESSAGES.PLANS));
      }
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void fetchPlans();
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchPlans]);

  return { plans, isLoading, error, retry: fetchPlans };
}
