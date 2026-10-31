import { useCallback, useEffect, useState } from 'react';
import { quotationService } from '../services/quotationService';
import type { ProfessionalQuotationDetail } from '../types/quotation';

export interface UseProfessionalQuotationDetailResult {
  readonly quotation: ProfessionalQuotationDetail | null;
  readonly isLoading: boolean;
  readonly error: string | null;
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

  const fetchDetail = useCallback(async (id: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await quotationService.getMyQuotationDetail(id);
      setQuotation(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocurrió un error al cargar el detalle.');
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
    refetch,
  };
}
