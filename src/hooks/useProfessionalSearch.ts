import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { searchService } from '../services/searchService';
import type {
  PageResult,
  ProfessionalSearchFilters,
  ProfessionalSummaryItem,
} from '../types/search';

export const SEARCH_PAGE_SIZE = 10;

export interface UseProfessionalSearchResult {
  readonly professionals: readonly ProfessionalSummaryItem[];
  readonly isLoading: boolean;
  readonly isLoadingMore: boolean;
  readonly error: string | null;
  readonly currentPage: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
  readonly loadMore: () => Promise<void>;
  readonly refetch: () => Promise<void>;
}

export function useProfessionalSearch(
  appliedFilters: ProfessionalSearchFilters,
): UseProfessionalSearchResult {
  const { logout } = useAuth();

  const [professionals, setProfessionals] = useState<readonly ProfessionalSummaryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [hasNext, setHasNext] = useState(false);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const filtersRef = useRef(appliedFilters);
  filtersRef.current = appliedFilters;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchPage = useCallback(
    async (
      pageToFetch: number,
      isAppend: boolean,
    ): Promise<PageResult<ProfessionalSummaryItem> | null> => {
      const filters = filtersRef.current;
      if (!filters.tradeCode || filters.tradeCode.trim().length === 0) {
        if (!isAppend) {
          setProfessionals([]);
          setCurrentPage(0);
          setTotalElements(0);
          setTotalPages(0);
          setHasNext(false);
          setError(null);
          setIsLoading(false);
          setIsLoadingMore(false);
        }
        return null;
      }

      const requestId = ++requestIdRef.current;

      if (isAppend) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const queryParams: ProfessionalSearchFilters = {
          ...filters,
          page: pageToFetch,
          size: filters.size ?? SEARCH_PAGE_SIZE,
        };

        const response = await searchService.searchProfessionals(
          queryParams,
          logout,
        );

        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return null;
        }

        if (isAppend) {
          setProfessionals((prev) => [...prev, ...response.content]);
        } else {
          setProfessionals(response.content);
        }

        setCurrentPage(response.page);
        setTotalElements(response.totalElements);
        setTotalPages(response.totalPages);
        setHasNext(response.hasNext);
        return response;
      } catch {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return null;
        }
        setError('No pudimos cargar los resultados. Por favor, intentá nuevamente.');
        return null;
      } finally {
        if (isMountedRef.current && requestIdRef.current === requestId) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [logout],
  );

  // Cada vez que appliedFilters cambia (por referencia o valor), se reinicia a página 0 y reemplaza lista
  useEffect(() => {
    void fetchPage(0, false);
  }, [
    appliedFilters.tradeCode,
    appliedFilters.minVisitCost,
    appliedFilters.maxVisitCost,
    appliedFilters.hasDocument,
    appliedFilters.isVerified,
    appliedFilters.clientLatitude,
    appliedFilters.clientLongitude,
    appliedFilters.maxDistanceKm,
    appliedFilters.sortBy,
    appliedFilters.sortOrder,
    fetchPage,
  ]);

  const loadMore = useCallback(async (): Promise<void> => {
    if (isLoading || isLoadingMore || !hasNext) {
      return;
    }
    await fetchPage(currentPage + 1, true);
  }, [currentPage, fetchPage, hasNext, isLoading, isLoadingMore]);

  const refetch = useCallback(async (): Promise<void> => {
    await fetchPage(0, false);
  }, [fetchPage]);

  return {
    professionals,
    isLoading,
    isLoadingMore,
    error,
    currentPage,
    totalElements,
    totalPages,
    hasNext,
    loadMore,
    refetch,
  };
}
