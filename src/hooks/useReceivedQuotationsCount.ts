import { useEffect, useState } from 'react';
import { quotationService } from '../services/quotationService';

/** Tope de solicitudes incluidas en la consulta agregada del dashboard. */
const MAX_REQUESTS = 20;

export interface UseReceivedQuotationsCountResult {
  readonly count: number;
  readonly isLoading: boolean;
}

/**
 * Cantidad de cotizaciones recibidas (estado SENT, vigentes) en las solicitudes indicadas.
 * Se pasan solo las solicitudes abiertas, así el conteo ignora las ya contratadas o cerradas.
 */
export function useReceivedQuotationsCount(
  requestIds: readonly number[],
  enabled: boolean,
): UseReceivedQuotationsCountResult {
  const [count, setCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const key = requestIds.join(',');

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const ids = key === '' ? [] : key.split(',').map(Number).slice(0, MAX_REQUESTS);
    if (ids.length === 0) {
      setCount(0);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    void quotationService
      .countSentForRequests(ids)
      .then((total) => {
        if (cancelled) {
          return;
        }
        setCount(total);
        setIsLoading(false);
      })
      .catch(() => {
        // Como antes con allSettled, un fallo parcial no aporta al conteo.
        if (cancelled) {
          return;
        }
        setCount(0);
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [key, enabled]);

  return { count, isLoading };
}
