import { useCallback, useEffect, useState } from 'react';
import { workHistoryService } from '../services/workHistoryService';
import type {
  ProfessionalWorkHistoryItemDTO,
  WorkFinancialSummaryDTO,
} from '../types/workHistory';

export interface UseWorkFinancialSummaryResult {
  readonly status: 'idle' | 'loading' | 'success' | 'error';
  readonly data: WorkFinancialSummaryDTO | null;
  readonly serviceDetail: ProfessionalWorkHistoryItemDTO | null;
  readonly error: string | null;
  readonly reload: () => void;
}

export function useWorkFinancialSummary(serviceRequestId: number): UseWorkFinancialSummaryResult {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('loading');
  const [data, setData] = useState<WorkFinancialSummaryDTO | null>(null);
  const [serviceDetail, setServiceDetail] = useState<ProfessionalWorkHistoryItemDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  const reload = useCallback(() => {
    setReloadTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    async function fetchData() {
      setStatus('loading');
      setError(null);

      try {
        const [summary, historyPage] = await Promise.all([
          workHistoryService.getFinancialSummary(serviceRequestId),
          Promise.resolve()
            .then(() => workHistoryService.getWorkHistory())
            .catch(() => null),
        ]);

        if (isCancelled) return;

        setData(summary);

        if (historyPage) {
          const found = historyPage.content.find((item) => item.serviceRequestId === serviceRequestId);
          if (found) {
            setServiceDetail(found);
          }
        }

        setStatus('success');
      } catch (err: unknown) {
        if (isCancelled) return;
        const msg = err instanceof Error ? err.message : 'Error al obtener la liquidación del servicio';
        setError(msg);
        setStatus('error');
      }
    }

    if (serviceRequestId) {
      fetchData();
    }

    return () => {
      isCancelled = true;
    };
  }, [serviceRequestId, reloadTrigger]);

  return {
    status,
    data,
    serviceDetail,
    error,
    reload,
  };
}
