import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PLATFORM_CONFIG_ERROR_MESSAGES,
  platformConfigService,
} from '../services/platformConfigService';

export interface UseCommissionRateResult {
  /** Tasa de comisión vigente como fracción decimal (`0.1` = 10 %); `null` hasta que carga o si falla. */
  commissionRate: number | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
  /** Reemplaza la tasa en memoria (por ejemplo, tras guardarla desde el panel de administración). */
  setCommissionRate: (rate: number) => void;
}

/** Carga la tasa de comisión de la plataforma que informa el backend. */
export function useCommissionRate(): UseCommissionRateResult {
  const [commissionRate, setCommissionRate] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  const fetchRate = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const rate = await platformConfigService.getCommissionRate();
      if (isMountedRef.current) setCommissionRate(rate);
    } catch (err: unknown) {
      if (isMountedRef.current) {
        setError(err instanceof Error ? err.message : PLATFORM_CONFIG_ERROR_MESSAGES.LOAD);
      }
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void fetchRate();
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchRate]);

  return { commissionRate, isLoading, error, retry: fetchRate, setCommissionRate };
}
