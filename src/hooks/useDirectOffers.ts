import { useCallback, useEffect, useRef, useState } from 'react';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import type { ProfessionalServiceRequestSummary } from '../types/professionalSolicitud';
import { PROFESSIONAL_SOLICITUD_ERROR_MESSAGES } from '../types/professionalSolicitud';

const DIRECT_OFFERS_PAGE_SIZE = 6;

export interface UseDirectOffersResult {
  readonly offers: readonly ProfessionalServiceRequestSummary[];
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refetch: () => Promise<void>;
}

/** Ofertas de trabajo enviadas directamente al profesional autenticado. */
export function useDirectOffers(): UseDirectOffersResult {
  const [offers, setOffers] = useState<readonly ProfessionalServiceRequestSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const page = await professionalSolicitudService.listDirectOffers(0, DIRECT_OFFERS_PAGE_SIZE);
      if (isMountedRef.current) {
        setOffers(page.content);
      }
    } catch {
      if (isMountedRef.current) {
        setError(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN);
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void refetch();
    return () => {
      isMountedRef.current = false;
    };
  }, [refetch]);

  return { offers, isLoading, error, refetch };
}
