/**
 * Hook de aceptación de cotizaciones (US 9): Componente UI -> hook -> service.
 * Incluye anti-doble-envío para que un doble clic no dispare dos peticiones.
 */
import { useCallback, useRef, useState } from 'react';
import { quotationService } from '../services/quotationService';
import type {
  AcceptQuotationResponse,
  QuotationUiError,
} from '../types/quotation';
import { toQuotationUiError } from '../types/quotation';

export type AcceptQuotationStatus = 'idle' | 'accepting' | 'success' | 'error';

export interface UseAcceptQuotationResult {
  readonly status: AcceptQuotationStatus;
  readonly error: QuotationUiError | null;
  readonly accepted: AcceptQuotationResponse | null;
  /**
   * Devuelve el resultado de la contratación o `null` si la aceptación
   * falló o se ignoró un segundo intento concurrente.
   */
  readonly accept: (
    requestId: number,
    quotationId: number,
  ) => Promise<AcceptQuotationResponse | null>;
  /** Limpia el estado para una nueva operación. */
  readonly reset: () => void;
}

export function useAcceptQuotation(): UseAcceptQuotationResult {
  const [status, setStatus] = useState<AcceptQuotationStatus>('idle');
  const [error, setError] = useState<QuotationUiError | null>(null);
  const [accepted, setAccepted] = useState<AcceptQuotationResponse | null>(null);
  const isAcceptingRef = useRef(false);

  const reset = useCallback((): void => {
    if (isAcceptingRef.current) {
      return;
    }
    setStatus('idle');
    setError(null);
    setAccepted(null);
  }, []);

  const accept = useCallback(
    async (
      requestId: number,
      quotationId: number,
    ): Promise<AcceptQuotationResponse | null> => {
      if (isAcceptingRef.current) {
        return null;
      }

      isAcceptingRef.current = true;
      setStatus('accepting');
      setError(null);

      try {
        const result = await quotationService.accept(requestId, quotationId);
        setAccepted(result);
        setStatus('success');
        return result;
      } catch (cause: unknown) {
        setError(toQuotationUiError(cause));
        setStatus('error');
        return null;
      } finally {
        isAcceptingRef.current = false;
      }
    },
    [],
  );

  return { status, error, accepted, accept, reset };
}
