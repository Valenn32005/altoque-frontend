import { useCallback, useEffect, useState } from 'react';
import { clientWorkHistoryService } from '../services/clientWorkHistoryService';
import type {
  ClientWorkHistoryItemDTO,
  DatePeriodFilter,
} from '../types/clientWorkHistory';
import { getCurrentMonthPeriod } from '../utils/workHistoryDate';

export interface UseClientWorkHistoryResult {
  readonly status: 'idle' | 'loading' | 'success' | 'error';
  readonly items: readonly ClientWorkHistoryItemDTO[];
  readonly totalElements: number;
  readonly totalPages: number;
  readonly periodFilter: DatePeriodFilter;
  readonly setPeriodFilter: (filter: DatePeriodFilter) => void;
  readonly error: string | null;
  readonly reload: () => void;
  readonly page: number;
  readonly setPage: (page: number) => void;
}

/**
 * Hook de lista única del historial de trabajos terminados del cliente
 * (sin pestañas: el backend siempre devuelve COMPLETED).
 */
export function useClientWorkHistory(initialPeriod?: DatePeriodFilter): UseClientWorkHistoryResult {
  const [periodFilter, setPeriodFilterState] = useState<DatePeriodFilter>(
    () => initialPeriod ?? getCurrentMonthPeriod(),
  );
  const [page, setPageState] = useState(0);

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('loading');
  const [items, setItems] = useState<readonly ClientWorkHistoryItemDTO[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const [reloadTrigger, setReloadTrigger] = useState(0);

  const reload = useCallback(() => {
    setReloadTrigger((prev) => prev + 1);
  }, []);

  const setPeriodFilter = useCallback((newFilter: DatePeriodFilter) => {
    setPeriodFilterState(newFilter);
    setPageState(0);
  }, []);

  const setPage = useCallback((newPage: number) => {
    setPageState(newPage);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      setStatus('loading');
      setError(null);

      try {
        const response = await clientWorkHistoryService.getWorkHistory({
          page,
          size: 20,
          from: periodFilter.from,
          to: periodFilter.to,
        });

        if (isCancelled) return;

        setItems(response.content);
        setTotalElements(response.totalElements);
        setTotalPages(response.totalPages);
        setStatus('success');
      } catch (err: unknown) {
        if (isCancelled) return;
        const msg =
          err instanceof Error ? err.message : 'Error al cargar el historial de trabajos';
        setError(msg);
        setStatus('error');
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [periodFilter, page, reloadTrigger]);

  return {
    status,
    items,
    totalElements,
    totalPages,
    periodFilter,
    setPeriodFilter,
    error,
    reload,
    page,
    setPage,
  };
}
