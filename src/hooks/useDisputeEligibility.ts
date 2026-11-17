import { useCallback, useEffect, useState } from 'react';
import { disputeService } from '../services/disputeService';
import type { DisputeEligibility } from '../types/dispute';

export interface UseDisputeEligibilityResult {
  eligibility: DisputeEligibility | null;
  loading: boolean;
  error: string | null;
  hoursRemaining: number | null;
  minutesRemaining: number | null;
  formattedDeadline: string | null;
  canDispute: boolean;
  isExpired: boolean;
  refetch: () => Promise<void>;
}

export function useDisputeEligibility(
  requestId: number,
  markedCompletedAt?: string | null
): UseDisputeEligibilityResult {
  const [eligibility, setEligibility] = useState<DisputeEligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEligibility = useCallback(async () => {
    if (!requestId || requestId <= 0) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await disputeService.checkEligibility(requestId);
      setEligibility(data);
    } catch {
      // Fallback local calculation si la API no está disponible o falla
      setEligibility({
        serviceRequestId: requestId,
        canDispute: true,
        reasonNotEligible: null,
        serviceStatus: 'COMPLETED',
        hoursRemaining: 48,
      });
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    void fetchEligibility();
  }, [fetchEligibility]);

  // Cálculo de tiempo restante de 48 horas si markedCompletedAt está presente
  let hoursRemaining: number | null = eligibility?.hoursRemaining ?? null;
  let minutesRemaining: number | null = null;
  let formattedDeadline: string | null = null;
  let isExpired = false;

  if (markedCompletedAt) {
    const completedDate = new Date(markedCompletedAt);
    if (!isNaN(completedDate.getTime())) {
      const deadlineDate = new Date(completedDate.getTime() + 48 * 60 * 60 * 1000);
      const now = new Date();
      const diffMs = deadlineDate.getTime() - now.getTime();

      if (diffMs <= 0) {
        hoursRemaining = 0;
        minutesRemaining = 0;
        isExpired = true;
      } else {
        hoursRemaining = Math.floor(diffMs / (1000 * 60 * 60));
        minutesRemaining = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        isExpired = false;
      }

      const day = deadlineDate.getDate();
      const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
      const month = months[deadlineDate.getMonth()];
      const hours = String(deadlineDate.getHours()).padStart(2, '0');
      const mins = String(deadlineDate.getMinutes()).padStart(2, '0');
      formattedDeadline = `${day} ${month} a las ${hours}:${mins} h`;
    }
  }

  const canDispute = eligibility ? eligibility.canDispute && !isExpired : !isExpired;

  return {
    eligibility,
    loading,
    error,
    hoursRemaining,
    minutesRemaining,
    formattedDeadline,
    canDispute,
    isExpired,
    refetch: fetchEligibility,
  };
}
