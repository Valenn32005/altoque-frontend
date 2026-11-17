/**
 * Hook de cotizaciones recibidos por el Cliente para una solicitud (US 19C, US 08).
 * Componente UI -> hook -> service -> apiClient (constitución).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { quotationService } from '../services/quotationService';
import type {
  QuotationSortBy,
  QuotationStatus,
  QuotationSummary,
  QuotationUiError,
  ServiceRequestComparisonHeader,
} from '../types/quotation';
import { toQuotationUiError } from '../types/quotation';

export type ClientQuotationsStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseClientQuotationsResult {
  readonly status: ClientQuotationsStatus;
  readonly quotations: readonly QuotationSummary[];
  readonly rawQuotations: readonly QuotationSummary[];
  readonly serviceRequest: ServiceRequestComparisonHeader | null;
  /** US-39: cotizaciones vigentes (SENT) de la solicitud, para el trigger del asistente. */
  readonly activeQuotationsCount: number;
  readonly error: QuotationUiError | null;
  readonly reload: () => void;
  readonly sortBy: QuotationSortBy;
  readonly setSortBy: (sort: QuotationSortBy) => void;
  readonly statusFilter: QuotationStatus | 'ALL';
  readonly setStatusFilter: (filter: QuotationStatus | 'ALL') => void;
}

export function sortQuotations(
  items: readonly QuotationSummary[],
  criterion: QuotationSortBy,
): readonly QuotationSummary[] {
  const sorted = [...items];

  switch (criterion) {
    case 'PRICE_ASC':
      sorted.sort((a, b) => a.amount - b.amount || b.id - a.id);
      break;
    case 'PRICE_DESC':
      sorted.sort((a, b) => b.amount - a.amount || b.id - a.id);
      break;
    case 'RATING_DESC':
      sorted.sort((a, b) => {
        const ratingDiff = (b.averageRating ?? 0) - (a.averageRating ?? 0);
        if (ratingDiff !== 0) return ratingDiff;
        return (b.totalReviews ?? 0) - (a.totalReviews ?? 0) || b.id - a.id;
      });
      break;
    case 'TIME_ASC':
      sorted.sort(
        (a, b) => a.estimatedMinutes - b.estimatedMinutes || a.amount - b.amount,
      );
      break;
    case 'DATE_DESC':
    default:
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          b.id - a.id,
      );
      break;
  }

  return sorted;
}

export function filterQuotations(
  items: readonly QuotationSummary[],
  filter: QuotationStatus | 'ALL',
): readonly QuotationSummary[] {
  if (filter === 'ALL') {
    return items;
  }
  return items.filter((q) => q.status === filter);
}

export function useClientQuotations(
  requestId: number | null,
): UseClientQuotationsResult {
  const [status, setStatus] = useState<ClientQuotationsStatus>(
    requestId === null ? 'idle' : 'loading',
  );
  const [rawQuotations, setRawQuotations] = useState<readonly QuotationSummary[]>([]);
  const [activeQuotationsCount, setActiveQuotationsCount] = useState<number>(0);
  const [serviceRequest, setServiceRequest] =
    useState<ServiceRequestComparisonHeader | null>(null);
  const [error, setError] = useState<QuotationUiError | null>(null);
  const [sortBy, setSortBy] = useState<QuotationSortBy>('DATE_DESC');
  const [statusFilter, setStatusFilter] = useState<QuotationStatus | 'ALL'>('ALL');

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const load = useCallback(async (): Promise<void> => {
    if (requestId === null) {
      setStatus('idle');
      setRawQuotations([]);
      setActiveQuotationsCount(0);
      setServiceRequest(null);
      setError(null);
      return;
    }

    const currentRequest = ++requestIdRef.current;
    setStatus('loading');
    setError(null);

    try {
      let data: readonly QuotationSummary[] = [];

      if (typeof quotationService.getServiceRequestQuotations === 'function') {
        const response = await quotationService.getServiceRequestQuotations(
          requestId,
          {
            status: statusFilter === 'ALL' ? undefined : statusFilter,
            sortBy,
          },
        );
        data = response.quotations;
        setServiceRequest(response.serviceRequest);
      } else {
        data = await quotationService.listForRequest(requestId, {
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          sortBy,
        });
      }

      if (!isMountedRef.current || requestIdRef.current !== currentRequest) {
        return;
      }

      setRawQuotations(data);
      // Solo el listado sin filtro permite conocer el total real de cotizaciones
      // vigentes; con un filtro activo se conserva el último valor conocido.
      if (statusFilter === 'ALL') {
        setActiveQuotationsCount(data.filter((q) => q.status === 'SENT').length);
      }
      setStatus('success');
    } catch (cause: unknown) {
      if (!isMountedRef.current || requestIdRef.current !== currentRequest) {
        return;
      }
      setRawQuotations([]);
      setServiceRequest(null);
      setActiveQuotationsCount(0);
      setError(toQuotationUiError(cause));
      setStatus('error');
    }
  }, [requestId, statusFilter, sortBy]);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback((): void => {
    void load();
  }, [load]);

  const quotations = useMemo(() => {
    const filtered = filterQuotations(rawQuotations, statusFilter);
    return sortQuotations(filtered, sortBy);
  }, [rawQuotations, statusFilter, sortBy]);

  return {
    status,
    quotations,
    rawQuotations,
    activeQuotationsCount,
    serviceRequest,
    error,
    reload,
    sortBy,
    setSortBy,
    statusFilter,
    setStatusFilter,
  };
}
