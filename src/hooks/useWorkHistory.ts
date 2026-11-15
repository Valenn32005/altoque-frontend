import { useCallback, useEffect, useState } from 'react';
import { workHistoryService } from '../services/workHistoryService';
import type {
  DatePeriodFilter,
  ProfessionalWorkHistoryItemDTO,
  WorkHistoryStatusFilter,
} from '../types/workHistory';
import { getCurrentMonthPeriod } from '../utils/workHistoryDate';

export interface UseWorkHistoryResult {
  readonly status: 'idle' | 'loading' | 'success' | 'error';
  readonly items: readonly ProfessionalWorkHistoryItemDTO[];
  readonly totalElements: number;
  readonly totalPages: number;
  readonly activeTab: WorkHistoryStatusFilter;
  readonly setActiveTab: (tab: WorkHistoryStatusFilter) => void;
  readonly periodFilter: DatePeriodFilter;
  readonly setPeriodFilter: (filter: DatePeriodFilter) => void;
  readonly counts: {
    readonly hired: number;
    readonly completed: number;
  };
  readonly error: string | null;
  readonly reload: () => void;
  readonly page: number;
  readonly setPage: (page: number) => void;
}

export function useWorkHistory(
  initialTab: WorkHistoryStatusFilter = 'HIRED',
  initialPeriod?: DatePeriodFilter,
): UseWorkHistoryResult {
  const [activeTab, setActiveTabState] = useState<WorkHistoryStatusFilter>(initialTab);
  const [periodFilter, setPeriodFilterState] = useState<DatePeriodFilter>(
    () => initialPeriod ?? getCurrentMonthPeriod(),
  );
  const [page, setPage] = useState(0);

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('loading');
  const [items, setItems] = useState<readonly ProfessionalWorkHistoryItemDTO[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState<{ hired: number; completed: number }>({ hired: 0, completed: 0 });
  const [error, setError] = useState<string | null>(null);

  const [reloadTrigger, setReloadTrigger] = useState(0);

  const reload = useCallback(() => {
    setReloadTrigger((prev) => prev + 1);
  }, []);

  const setActiveTab = useCallback((tab: WorkHistoryStatusFilter) => {
    setActiveTabState(tab);
    setPage(0);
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
        const otherTab: WorkHistoryStatusFilter = activeTab === 'HIRED' ? 'COMPLETED' : 'HIRED';

        const [activeResponse, otherResponse] = await Promise.all([
          workHistoryService.getWorkHistory({
            page,
            size: 20,
            status: activeTab,
            from: periodFilter.from,
            to: periodFilter.to,
          }),
          workHistoryService.getWorkHistory({
            page: 0,
            size: 1,
            status: otherTab,
            from: periodFilter.from,
            to: periodFilter.to,
          }),
        ]);

        if (isCancelled) return;

        setItems(activeResponse.content);
        setTotalElements(activeResponse.totalElements);
        setTotalPages(activeResponse.totalPages);

        if (activeTab === 'HIRED') {
          setCounts({
            hired: activeResponse.totalElements,
            completed: otherResponse.totalElements,
          });
        } else {
          setCounts({
            hired: otherResponse.totalElements,
            completed: activeResponse.totalElements,
          });
        }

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
  }, [activeTab, periodFilter, page, reloadTrigger]);

  return {
    status,
    items,
    totalElements,
    totalPages,
    activeTab,
    setActiveTab,
    periodFilter,
    setPeriodFilter,
    counts,
    error,
    reload,
    page,
    setPage,
  };
}
