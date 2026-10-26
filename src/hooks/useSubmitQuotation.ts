/**
 * Hook de envío de presupuestos (US-4B): Componente UI -> hook -> service.
 * Incluye anti-doble-envío para que un doble clic no dispare dos peticiones.
 */
import { useCallback, useRef, useState } from 'react';
import { quotationService } from '../services/quotationService';
import type {
  CreateQuotationRequest,
  QuotationResponse,
  QuotationUiError,
} from '../types/quotation';
import { toQuotationUiError } from '../types/quotation';

export type SubmitQuotationStatus =
  | 'idle'
  | 'submitting'
  | 'success'
  | 'error';

export interface UseSubmitQuotationResult {
  readonly status: SubmitQuotationStatus;
  readonly error: QuotationUiError | null;
  readonly quotation: QuotationResponse | null;
  /**
   * Devuelve la cotización creada o `null` si el envío falló o se ignoró un
   * segundo intento concurrente.
   */
  readonly submit: (
    requestId: number,
    payload: CreateQuotationRequest,
  ) => Promise<QuotationResponse | null>;
  /** Limpia el estado para una nueva apertura del formulario. */
  readonly reset: () => void;
}

export function useSubmitQuotation(): UseSubmitQuotationResult {
  const [status, setStatus] = useState<SubmitQuotationStatus>('idle');
  const [error, setError] = useState<QuotationUiError | null>(null);
  const [quotation, setQuotation] = useState<QuotationResponse | null>(null);
  const isSubmittingRef = useRef(false);

  const reset = useCallback((): void => {
    if (isSubmittingRef.current) {
      return;
    }
    setStatus('idle');
    setError(null);
    setQuotation(null);
  }, []);

  const submit = useCallback(
    async (
      requestId: number,
      payload: CreateQuotationRequest,
    ): Promise<QuotationResponse | null> => {
      if (isSubmittingRef.current) {
        return null;
      }

      isSubmittingRef.current = true;
      setStatus('submitting');
      setError(null);
      setQuotation(null);

      try {
        const result = await quotationService.submit(requestId, payload);
        setQuotation(result);
        setStatus('success');
        return result;
      } catch (cause: unknown) {
        setError(toQuotationUiError(cause));
        setStatus('error');
        return null;
      } finally {
        isSubmittingRef.current = false;
      }
    },
    [],
  );

  return { status, error, quotation, submit, reset };
}
