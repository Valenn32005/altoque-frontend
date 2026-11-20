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

const HISTORY_SEARCH_PAGE_SIZE = 50;
const HISTORY_SEARCH_MAX_PAGES = 20;

/**
 * Busca el trabajo en el historial recorriendo las páginas necesarias (el
 * título, el cliente y la fecha no vienen en el detalle financiero). Un error
 * de la búsqueda no bloquea la liquidación: devuelve null.
 */
async function findHistoryItem(
  serviceRequestId: number,
): Promise<ProfessionalWorkHistoryItemDTO | null> {
  try {
    for (let page = 0; page < HISTORY_SEARCH_MAX_PAGES; page += 1) {
      const result = await workHistoryService.getWorkHistory({
        page,
        size: HISTORY_SEARCH_PAGE_SIZE,
      });
      const found = result.content.find((item) => item.serviceRequestId === serviceRequestId);
      if (found) {
        return found;
      }
      if (page >= result.totalPages - 1) {
        return null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function useWorkFinancialSummary(serviceRequestId: number | null): UseWorkFinancialSummaryResult {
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

    // Sin un id válido no hay nada que consultar: se termina en error para que la
    // pantalla muestre el mensaje y las acciones de reintento/volver.
    if (serviceRequestId === null || !Number.isFinite(serviceRequestId) || serviceRequestId <= 0) {
      setStatus('error');
      setError('El identificador del trabajo no es válido.');
      setData(null);
      setServiceDetail(null);
      return;
    }

    // Constante local ya validada: TypeScript no estrecha el parámetro dentro del closure.
    const requestId: number = serviceRequestId;

    async function fetchData() {
      setStatus('loading');
      setError(null);

      try {
        const [summary, found] = await Promise.all([
          workHistoryService.getFinancialSummary(requestId),
          findHistoryItem(requestId),
        ]);

        if (isCancelled) return;

        setData(summary);

        if (found) {
          setServiceDetail(found);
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
