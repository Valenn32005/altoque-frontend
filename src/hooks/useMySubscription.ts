import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SUBSCRIPTION_ERROR_MESSAGES,
  subscriptionService,
} from '../services/subscriptionService';
import { getSubscriptionErrorMessage } from '../utils/subscriptionErrorMessages';
import type { ProfessionalSubscription } from '../types/subscription';

export interface UseMySubscriptionResult {
  subscription: ProfessionalSubscription | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<ProfessionalSubscription | null>;
}

/** Suscripción vigente del profesional autenticado. */
export function useMySubscription(): UseMySubscriptionResult {
  const [subscription, setSubscription] = useState<ProfessionalSubscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  const fetchSubscription = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await subscriptionService.getMySubscription();
      if (isMountedRef.current) setSubscription(data);
      return data;
    } catch (err: unknown) {
      if (isMountedRef.current) {
        setError(getSubscriptionErrorMessage(err, SUBSCRIPTION_ERROR_MESSAGES.SUBSCRIPTION));
      }
      return null;
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void fetchSubscription();
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchSubscription]);

  return { subscription, isLoading, error, refetch: fetchSubscription };
}
