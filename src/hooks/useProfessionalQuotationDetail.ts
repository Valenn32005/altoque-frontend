import { useCallback, useEffect, useState } from 'react';
import { quotationService } from '../services/quotationService';
import {
  QuotationApiError,
  type ProfessionalQuotationDetail,
  type QuotationErrorCode,
} from '../types/quotation';

export interface UseProfessionalQuotationDetailResult {
  readonly quotation: ProfessionalQuotationDetail | null;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly errorCode: QuotationErrorCode | null;
  readonly errorStatusCode: number | null;
  readonly refetch: () => Promise<void>;
}

export function useProfessionalQuotationDetail(
  quotationId: number | null,
): UseProfessionalQuotationDetailResult {
  const [quotation, setQuotation] = useState<ProfessionalQuotationDetail | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<QuotationErrorCode | null>(null);
  const [errorStatusCode, setErrorStatusCode] = useState<number | null>(null);

  const fetchDetail = useCallback(async (id: number) => {
    setIsLoading(true);
    setError(null);
    setErrorCode(null);
    setErrorStatusCode(null);
    try {
      const data = await quotationService.getMyQuotationDetail(id);
      setQuotation(data);
    } catch (err: unknown) {
      if (err instanceof QuotationApiError) {
        setError(err.message);
        setErrorCode(err.code);
        setErrorStatusCode(err.statusCode ?? null);
      } else if (err instanceof Error) {
        setError(err.message);
        setErrorCode('UNKNOWN');
        setErrorStatusCode(null);
      } else {
        setError('Ocurrió un error al cargar el detalle.');
        setErrorCode('UNKNOWN');
        setErrorStatusCode(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (quotationId !== null && Number.isSafeInteger(quotationId) && quotationId > 0) {
      fetchDetail(quotationId);
    } else {
      setQuotation(null);
      setError(null);
      setErrorCode(null);
      setErrorStatusCode(null);
      setIsLoading(false);
    }
  }, [fetchDetail, quotationId]);

  const refetch = useCallback(async () => {
    if (quotationId !== null && quotationId > 0) {
      await fetchDetail(quotationId);
    }
  }, [fetchDetail, quotationId]);

  return {
    quotation,
    isLoading,
    error,
    errorCode,
    errorStatusCode,
    refetch,
  };
}
