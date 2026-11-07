import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { searchService } from '../services/searchService';
import type {
  PageResult,
  ProfessionalSearchFilters,
  ProfessionalSummaryItem,
} from '../types/search';
import { useProfessionalSearch } from './useProfessionalSearch';

const mockLogout = vi.fn();

vi.mock('./useAuth', () => ({
  useAuth: () => ({
    logout: mockLogout,
  }),
}));

vi.mock('../services/searchService', () => ({
  searchService: {
    searchProfessionals: vi.fn(),
  },
}));

describe('useProfessionalSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createItem = (id: string, name: string): ProfessionalSummaryItem => ({
    id,
    fullName: name,
    profileImageUrl: null,
    trades: [{ code: 'PLOMERIA', name: 'Plomería' }],
    specialties: [],
    averageRating: 4.5,
    reviewsCount: 5,
    visitCost: 10000,
    hasDocument: true,
    isVerified: true,
  });

  const createPageResult = (
    content: ProfessionalSummaryItem[],
    page: number,
    hasNext: boolean,
  ): PageResult<ProfessionalSummaryItem> => ({
    content,
    page,
    size: 10,
    totalElements: 20,
    totalPages: 2,
    isLast: !hasNext,
    hasNext,
  });

  it('ejecuta la búsqueda inicial aunque tradeCode esté vacío', async () => {
    const page0 = createPageResult([createItem('1', 'Juan Pérez')], 0, false);
    vi.mocked(searchService.searchProfessionals).mockResolvedValueOnce(page0);

    const filters: ProfessionalSearchFilters = { tradeCode: '' };
    const { result } = renderHook(() => useProfessionalSearch(filters));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(searchService.searchProfessionals).toHaveBeenCalledWith(
      expect.objectContaining({ tradeCode: '', page: 0 }),
      mockLogout,
    );
    expect(result.current.professionals).toHaveLength(1);
  });

  it('ejecuta búsqueda inicial cuando hay tradeCode y puebla los resultados', async () => {
    const page0 = createPageResult([createItem('1', 'Juan Pérez')], 0, true);
    vi.mocked(searchService.searchProfessionals).mockResolvedValueOnce(page0);

    const filters: ProfessionalSearchFilters = { tradeCode: 'PLOMERIA' };
    const { result } = renderHook(() => useProfessionalSearch(filters));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.professionals).toHaveLength(1);
    expect(result.current.professionals[0].fullName).toBe('Juan Pérez');
    expect(result.current.currentPage).toBe(0);
    expect(result.current.hasNext).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('loadMore agrega nuevos resultados al final de la lista (append)', async () => {
    const page0 = createPageResult([createItem('1', 'Juan Pérez')], 0, true);
    const page1 = createPageResult([createItem('2', 'Ana Gómez')], 1, false);

    vi.mocked(searchService.searchProfessionals)
      .mockResolvedValueOnce(page0)
      .mockResolvedValueOnce(page1);

    const filters: ProfessionalSearchFilters = { tradeCode: 'PLOMERIA' };
    const { result } = renderHook(() => useProfessionalSearch(filters));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.professionals).toHaveLength(1);

    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.professionals).toHaveLength(2);
    expect(result.current.professionals[0].fullName).toBe('Juan Pérez');
    expect(result.current.professionals[1].fullName).toBe('Ana Gómez');
    expect(result.current.currentPage).toBe(1);
    expect(result.current.hasNext).toBe(false);
  });

  it('resetea a página 0 y reemplaza lista al cambiar filtros', async () => {
    const page0 = createPageResult([createItem('1', 'Juan Pérez')], 0, false);
    const pageNueva = createPageResult([createItem('3', 'Carlos Ruiz')], 0, false);

    vi.mocked(searchService.searchProfessionals)
      .mockResolvedValueOnce(page0)
      .mockResolvedValueOnce(pageNueva);

    let filters: ProfessionalSearchFilters = { tradeCode: 'PLOMERIA' };
    const { result, rerender } = renderHook(
      ({ currentFilters }) => useProfessionalSearch(currentFilters),
      { initialProps: { currentFilters: filters } },
    );

    await waitFor(() => {
      expect(result.current.professionals).toHaveLength(1);
    });

    // Cambiamos oficio
    filters = { tradeCode: 'ELECTRICISTA' };
    rerender({ currentFilters: filters });

    await waitFor(() => {
      expect(result.current.professionals).toHaveLength(1);
      expect(result.current.professionals[0].fullName).toBe('Carlos Ruiz');
    });

    expect(result.current.currentPage).toBe(0);
  });

  it('pasa el callback logout y setea error si searchService falla', async () => {
    vi.mocked(searchService.searchProfessionals).mockImplementation(
      async (_params, onUnauthorized) => {
        if (onUnauthorized) {
          onUnauthorized();
        }
        throw new Error('Unauthorized');
      },
    );

    const filters: ProfessionalSearchFilters = { tradeCode: 'PLOMERIA' };
    const { result } = renderHook(() => useProfessionalSearch(filters));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe('No pudimos cargar los resultados. Por favor, intentá nuevamente.');
    expect(result.current.professionals).toEqual([]);
  });
});
