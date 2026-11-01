import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { favoritesService } from '../services/favoritesService';
import type {
  FavoriteProfessionalItem,
  FavoritesListState,
} from '../types/favorites';

export interface UseFavoritesListOptions {
  initialPage?: number;
  pageSize?: number;
}

export interface UseFavoritesListReturn extends FavoritesListState {
  isRemovingId: string | null;
  goToPage: (page: number) => void;
  refetch: () => Promise<void>;
  removeFavoriteFromList: (professionalId: string) => Promise<boolean>;
}

export function useFavoritesList(
  options?: UseFavoritesListOptions,
): UseFavoritesListReturn {
  const { user, isAuthenticated } = useAuth();
  const isClient = isAuthenticated && user?.role === 'CLIENT';

  const [items, setItems] = useState<FavoriteProfessionalItem[]>([]);
  const [page, setPage] = useState<number>(options?.initialPage ?? 0);
  const [pageSize] = useState<number>(options?.pageSize ?? 20);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalElements, setTotalElements] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isRemovingId, setIsRemovingId] = useState<string | null>(null);

  const fetchFavorites = useCallback(
    async (targetPage: number) => {
      if (!isClient) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await favoritesService.getFavorites(targetPage, pageSize);
        setItems(response.content || []);
        setTotalPages(response.totalPages || 0);
        setTotalElements(response.totalElements || 0);
        setPage(response.pageable?.pageNumber ?? targetPage);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Error al cargar profesionales favoritos',
        );
        setItems([]);
      } finally {
        setIsLoading(false);
      }
    },
    [isClient, pageSize],
  );

  useEffect(() => {
    fetchFavorites(page);
  }, [fetchFavorites, page]);

  const goToPage = useCallback(
    (newPage: number) => {
      setPage(newPage);
    },
    [],
  );

  const refetch = useCallback(async () => {
    await fetchFavorites(page);
  }, [fetchFavorites, page]);

  const removeFavoriteFromList = useCallback(
    async (professionalId: string): Promise<boolean> => {
      if (!isClient) {
        return false;
      }

      const previousItems = items;
      const previousTotal = totalElements;

      // Optimistic update: remoción inmediata en UI
      setIsRemovingId(professionalId);
      setItems((prev) => prev.filter((item) => item.id !== professionalId));
      setTotalElements((prev) => Math.max(0, prev - 1));
      setError(null);

      try {
        await favoritesService.removeFavorite(professionalId);
        return true;
      } catch (err: unknown) {
        // Rollback automático
        setItems(previousItems);
        setTotalElements(previousTotal);
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo quitar de favoritos. Intentalo de nuevo.',
        );
        return false;
      } finally {
        setIsRemovingId(null);
      }
    },
    [isClient, items, totalElements],
  );

  return {
    items,
    page,
    pageSize,
    totalPages,
    totalElements,
    isLoading,
    error,
    isRemovingId,
    goToPage,
    refetch,
    removeFavoriteFromList,
  };
}

export default useFavoritesList;
