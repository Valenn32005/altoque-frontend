import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useFavoritesList } from './useFavoritesList';
import { favoritesService } from '../services/favoritesService';
import { useAuth } from './useAuth';
import type { PaginatedFavoritesResponse } from '../types/favorites';

vi.mock('../services/favoritesService', () => ({
  favoritesService: {
    getFavorites: vi.fn(),
    removeFavorite: vi.fn(),
    checkIsFavorite: vi.fn(),
    addFavorite: vi.fn(),
  },
}));

vi.mock('./useAuth', () => ({
  useAuth: vi.fn(),
}));

const mockedGetFavorites = vi.mocked(favoritesService.getFavorites);
const mockedRemoveFavorite = vi.mocked(favoritesService.removeFavorite);
const mockedUseAuth = vi.mocked(useAuth);

const mockFavoritesPage: PaginatedFavoritesResponse = {
  content: [
    {
      id: 'prof-1',
      fullName: 'Carlos Gómez',
      profileImageUrl: null,
      trades: [{ id: 1, name: 'Plomero' }],
      ratingSummary: { averageRating: 4.9, totalReviews: 12, hasReviews: true },
      zoneCoverage: 'Palermo',
      favoritedAt: '2026-10-30T10:00:00Z',
    },
    {
      id: 'prof-2',
      fullName: 'Ana Martínez',
      profileImageUrl: '/media/ana.jpg',
      trades: [{ id: 2, name: 'Electricista' }],
      ratingSummary: { averageRating: 5.0, totalReviews: 20, hasReviews: true },
      zoneCoverage: 'Belgrano',
      favoritedAt: '2026-10-30T11:00:00Z',
    },
  ],
  pageable: { pageNumber: 0, pageSize: 20 },
  totalElements: 2,
  totalPages: 1,
  last: true,
  first: true,
  empty: false,
};

describe('useFavoritesList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth.mockReturnValue({
      user: {
        id: 1,
        fullName: 'Cliente',
        email: 'cli@test.com',
        role: 'CLIENT',
        profilePhotoUrl: null,
        token: 'jwt-cli-123',
        authenticatedAt: 1700000000000,
      },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      pendingRoleSelection: null,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      selectRole: vi.fn(),
      switchRole: vi.fn(),
      establishSession: vi.fn(),
      updateSessionUser: vi.fn(),
      logout: vi.fn(),
    });
  });

  it('obtiene la primera página de favoritos al montar', async () => {
    mockedGetFavorites.mockResolvedValueOnce(mockFavoritesPage);

    const { result } = renderHook(() => useFavoritesList());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.items).toHaveLength(2);
    expect(result.current.totalElements).toBe(2);
    expect(result.current.totalPages).toBe(1);
    expect(result.current.page).toBe(0);
    expect(mockedGetFavorites).toHaveBeenCalledWith(0, 20);
  });

  it('permite cambiar de página con goToPage', async () => {
    mockedGetFavorites.mockResolvedValueOnce(mockFavoritesPage);
    const { result } = renderHook(() => useFavoritesList());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    mockedGetFavorites.mockResolvedValueOnce({
      ...mockFavoritesPage,
      pageable: { pageNumber: 1, pageSize: 20 },
      first: false,
      last: true,
    });

    act(() => {
      result.current.goToPage(1);
    });

    await waitFor(() => {
      expect(result.current.page).toBe(1);
    });

    expect(mockedGetFavorites).toHaveBeenCalledWith(1, 20);
  });

  it('remueve un elemento de forma optimista con removeFavoriteFromList', async () => {
    mockedGetFavorites.mockResolvedValueOnce(mockFavoritesPage);
    let resolveDelete: () => void = () => {};
    mockedRemoveFavorite.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveDelete = resolve;
      }),
    );

    const { result } = renderHook(() => useFavoritesList());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.items).toHaveLength(2);

    let removePromise: Promise<boolean>;
    act(() => {
      removePromise = result.current.removeFavoriteFromList('prof-1');
    });

    // Optimista inmediato en la lista
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].id).toBe('prof-2');
    expect(result.current.totalElements).toBe(1);
    expect(result.current.isRemovingId).toBe('prof-1');

    await act(async () => {
      resolveDelete();
      await removePromise;
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.isRemovingId).toBeNull();
  });

  it('revierte la lista (rollback) si removeFavorite falla en el backend', async () => {
    mockedGetFavorites.mockResolvedValueOnce(mockFavoritesPage);
    mockedRemoveFavorite.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useFavoritesList());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.items).toHaveLength(2);

    await act(async () => {
      await result.current.removeFavoriteFromList('prof-1');
    });

    // Rollback: se restauran los 2 elementos
    expect(result.current.items).toHaveLength(2);
    expect(result.current.totalElements).toBe(2);
    expect(result.current.error).toBeTruthy();
    expect(result.current.isRemovingId).toBeNull();
  });

  it('maneja errores al obtener la lista de favoritos', async () => {
    mockedGetFavorites.mockRejectedValueOnce(new Error('Error de conexión'));

    const { result } = renderHook(() => useFavoritesList());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('Error de conexión');
    expect(result.current.items).toEqual([]);
  });
});
