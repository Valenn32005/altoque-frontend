import { useCallback, useEffect, useState } from 'react';
import { workHistoryService } from '../services/workHistoryService';
import type {
  DatePeriodFilter,
  ProfessionalWorkHistoryItemDTO,
} from '../types/workHistory';
import { getCurrentMonthPeriod } from '../utils/workHistoryDate';

export interface UseWorkHistoryResult {
  readonly status: 'idle' | 'loading' | 'success' | 'error';
  readonly items: readonly ProfessionalWorkHistoryItemDTO[];
  readonly totalElements: number;
  readonly totalPages: number;
  readonly periodFilter: DatePeriodFilter;
  readonly setPeriodFilter: (filter: DatePeriodFilter) => void;
  readonly counts: {
    readonly completed: number;
  };
  readonly error: string | null;
  readonly reload: () => void;
  readonly page: number;
  readonly setPage: (page: number) => void;
}

export function useWorkHistory(initialPeriod?: DatePeriodFilter): UseWorkHistoryResult {
  const [periodFilter, setPeriodFilterState] = useState<DatePeriodFilter>(
    () => initialPeriod ?? getCurrentMonthPeriod(),
  );
  const [page, setPage] = useState(0);

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('loading');
  const [items, setItems] = useState<readonly ProfessionalWorkHistoryItemDTO[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState<{ completed: number }>({ completed: 0 });
  const [error, setError] = useState<string | null>(null);

  const [reloadTrigger, setReloadTrigger] = useState(0);

  const reload = useCallback(() => {
    setReloadTrigger((prev) => prev + 1);
  }, []);

  const setPeriodFilter = useCallback((newFilter: DatePeriodFilter) => {
    setPeriodFilterState(newFilter);
    setPage(0);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      setStatus('loading');
      setError(null);

      try {
        // Enmienda 2026-11-15: el historial del profesional lista únicamente
        // trabajos completados (el backend rechaza otros estados con 400).
        const response = await workHistoryService.getWorkHistory({
          page,
          size: 20,
          status: 'COMPLETED',
          from: periodFilter.from,
          to: periodFilter.to,
        });

        if (isCancelled) return;

        setItems(response.content);
        setTotalElements(response.totalElements);
        setTotalPages(response.totalPages);
        setCounts({ completed: response.totalElements });

        setStatus('success');
      } catch (err: unknown) {
        if (isCancelled) return;
        const msg = err instanceof Error ? err.message : 'Error al cargar el historial de trabajos';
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
    counts,
    error,
    reload,
    page,
    setPage,
  };
}
