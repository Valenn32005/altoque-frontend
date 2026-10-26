/**
 * Hook de presupuestos recibidos por el Cliente para una solicitud (US 19C).
 * Componente UI -> hook -> service -> apiClient (constitución).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { quotationService } from '../services/quotationService';
import type {
  QuotationSummary,
  QuotationUiError,
} from '../types/quotation';
import { toQuotationUiError } from '../types/quotation';

export type ClientQuotationsStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseClientQuotationsResult {
  readonly status: ClientQuotationsStatus;
  readonly quotations: readonly QuotationSummary[];
  readonly error: QuotationUiError | null;
  readonly reload: () => void;
}

export function useClientQuotations(
  requestId: number | null,
): UseClientQuotationsResult {
  const [status, setStatus] = useState<ClientQuotationsStatus>(
    requestId === null ? 'idle' : 'loading',
  );
  const [quotations, setQuotations] = useState<readonly QuotationSummary[]>([]);
  const [error, setError] = useState<QuotationUiError | null>(null);
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const load = useCallback(async (): Promise<void> => {
    if (requestId === null) {
      setStatus('idle');
      setQuotations([]);
      setError(null);
      return;
    }

    const currentRequest = ++requestIdRef.current;
    setStatus('loading');
    setError(null);

    try {
      const data = await quotationService.listForRequest(requestId);
      if (!isMountedRef.current || requestIdRef.current !== currentRequest) {
        return;
      }
      setQuotations(data);
      setStatus('success');
    } catch (cause: unknown) {
      if (!isMountedRef.current || requestIdRef.current !== currentRequest) {
        return;
      }
      setQuotations([]);
      setError(toQuotationUiError(cause));
      setStatus('error');
    }
  }, [requestId]);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback((): void => {
    void load();
  }, [load]);

  return { status, quotations, error, reload };
}
