import { useCallback, useEffect, useState } from 'react';
import { quotationService } from '../services/quotationService';
import type {
  PagedProfessionalQuotationSummary,
  ProfessionalQuotationStatusFilter,
  ProfessionalQuotationStatus,
} from '../types/quotation';

export interface UseProfessionalQuotationsOptions {
  readonly initialFilter?: ProfessionalQuotationStatusFilter;
  readonly initialPage?: number;
  readonly pageSize?: number;
}

export interface UseProfessionalQuotationsResult {
  readonly quotations: PagedProfessionalQuotationSummary['content'];
  readonly pagination: {
    readonly page: number;
    readonly size: number;
    readonly totalElements: number;
    readonly totalPages: number;
    readonly isLast: boolean;
    readonly hasNext: boolean;
  } | null;
  readonly filter: ProfessionalQuotationStatusFilter;
  readonly setFilter: (filter: ProfessionalQuotationStatusFilter) => void;
  readonly setPage: (page: number) => void;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refetch: () => Promise<void>;
}

export function useProfessionalQuotations({
  initialFilter = 'ALL',
  initialPage = 0,
  pageSize = 10,
}: UseProfessionalQuotationsOptions = {}): UseProfessionalQuotationsResult {
  const [filter, setFilterState] =
    useState<ProfessionalQuotationStatusFilter>(initialFilter);
  const [page, setPageState] = useState<number>(initialPage);
  const [data, setData] = useState<PagedProfessionalQuotationSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchQuotations = useCallback(
    async (targetFilter: ProfessionalQuotationStatusFilter, targetPage: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const statusParam: ProfessionalQuotationStatus | undefined =
          targetFilter === 'ALL' ? undefined : targetFilter;
        const result = await quotationService.listMyQuotations({
          status: statusParam,
          page: targetPage,
          size: pageSize,
        });
        setData(result);
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Ocurrió un error al cargar tus cotizaciones.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [pageSize],
  );

  useEffect(() => {
    fetchQuotations(filter, page);
  }, [fetchQuotations, filter, page]);

  const setFilter = useCallback((newFilter: ProfessionalQuotationStatusFilter) => {
    setFilterState(newFilter);
    setPageState(0); // Reiniciar a página 0 al cambiar de filtro
  }, []);

  const setPage = useCallback((newPage: number) => {
    setPageState(newPage);
  }, []);

  const refetch = useCallback(async () => {
    await fetchQuotations(filter, page);
  }, [fetchQuotations, filter, page]);

  return {
    quotations: data ? data.content : [],
    pagination: data
      ? {
          page: data.page,
          size: data.size,
          totalElements: data.totalElements,
          totalPages: data.totalPages,
          isLast: data.isLast,
          hasNext: data.hasNext,
        }
      : null,
    filter,
    setFilter,
    setPage,
    isLoading,
    error,
    refetch,
  };
}
