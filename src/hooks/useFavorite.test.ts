import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useFavorite } from './useFavorite';
import { favoritesService } from '../services/favoritesService';
import { useAuth } from './useAuth';

vi.mock('../services/favoritesService', () => ({
  favoritesService: {
    checkIsFavorite: vi.fn(),
    addFavorite: vi.fn(),
    removeFavorite: vi.fn(),
    getFavorites: vi.fn(),
  },
}));

vi.mock('./useAuth', () => ({
  useAuth: vi.fn(),
}));

const mockedCheckIsFavorite = vi.mocked(favoritesService.checkIsFavorite);
const mockedAddFavorite = vi.mocked(favoritesService.addFavorite);
const mockedRemoveFavorite = vi.mocked(favoritesService.removeFavorite);
const mockedUseAuth = vi.mocked(useAuth);

describe('useFavorite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth.mockReturnValue({
      user: {
        id: 1,
        fullName: 'Cliente de Prueba',
        email: 'cliente@test.com',
        role: 'CLIENT',
        profilePhotoUrl: null,
        token: 'jwt-token-cli',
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

  it('inicializa con initialIsFavorite cuando se proporciona sin llamar a checkIsFavorite', () => {
    const { result } = renderHook(() =>
      useFavorite('prof-123', { initialIsFavorite: true }),
    );

    expect(result.current.isFavorite).toBe(true);
    expect(result.current.isLoading).toBe(false);
    expect(mockedCheckIsFavorite).not.toHaveBeenCalled();
  });

  it('consulta el estado inicial si initialIsFavorite es undefined y el usuario es CLIENT', async () => {
    mockedCheckIsFavorite.mockResolvedValueOnce(true);

    const { result } = renderHook(() => useFavorite('prof-123'));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isFavorite).toBe(true);
    expect(mockedCheckIsFavorite).toHaveBeenCalledWith('prof-123');
  });

  it('no consulta estado inicial si el usuario no tiene rol CLIENT', async () => {
    mockedUseAuth.mockReturnValue({
      user: {
        id: 2,
        fullName: 'Profesional Juan',
        email: 'prof@test.com',
        role: 'PROFESSIONAL',
        profilePhotoUrl: null,
        token: 'jwt-token-pro',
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

    const { result } = renderHook(() => useFavorite('prof-123'));

    expect(mockedCheckIsFavorite).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFavorite).toBe(false);
  });

  it('aplica actualización optimista inmediata a true y llama a addFavorite', async () => {
    let resolveAdd: () => void = () => {};
    mockedAddFavorite.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveAdd = resolve;
      }),
    );

    const { result } = renderHook(() =>
      useFavorite('prof-123', { initialIsFavorite: false }),
    );

    expect(result.current.isFavorite).toBe(false);

    let togglePromise: Promise<boolean>;
    act(() => {
      togglePromise = result.current.toggleFavorite();
    });

    // Optimista inmediato y botón bloqueado
    expect(result.current.isFavorite).toBe(true);
    expect(result.current.isToggling).toBe(true);
    expect(mockedAddFavorite).toHaveBeenCalledWith('prof-123');

    // Resuelve llamada de API
    await act(async () => {
      resolveAdd();
      await togglePromise;
    });

    expect(result.current.isFavorite).toBe(true);
    expect(result.current.isToggling).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('aplica actualización optimista inmediata a false y llama a removeFavorite', async () => {
    mockedRemoveFavorite.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() =>
      useFavorite('prof-123', { initialIsFavorite: true }),
    );

    expect(result.current.isFavorite).toBe(true);

    await act(async () => {
      await result.current.toggleFavorite();
    });

    expect(result.current.isFavorite).toBe(false);
    expect(result.current.isToggling).toBe(false);
    expect(mockedRemoveFavorite).toHaveBeenCalledWith('prof-123');
  });

  it('bloquea llamadas concurrentes mientras isToggling es true (prevención de doble clic)', async () => {
    let resolveAdd: () => void = () => {};
    mockedAddFavorite.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveAdd = resolve;
      }),
    );

    const { result } = renderHook(() =>
      useFavorite('prof-123', { initialIsFavorite: false }),
    );

    let firstToggle: Promise<boolean>;
    act(() => {
      firstToggle = result.current.toggleFavorite();
    });

    expect(result.current.isToggling).toBe(true);

    // Segundo clic inmediato durante la mutación
    let secondToggle: Promise<boolean>;
    act(() => {
      secondToggle = result.current.toggleFavorite();
    });

    // Solo se debe haber llamado una vez a la API
    expect(mockedAddFavorite).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveAdd();
      await firstToggle;
      await secondToggle;
    });

    expect(mockedAddFavorite).toHaveBeenCalledTimes(1);
  });

  it('revierte el estado (rollback) y registra error si la llamada API falla', async () => {
    mockedAddFavorite.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() =>
      useFavorite('prof-123', { initialIsFavorite: false }),
    );

    expect(result.current.isFavorite).toBe(false);

    await act(async () => {
      await result.current.toggleFavorite();
    });

    // Se revierte al estado previo
    expect(result.current.isFavorite).toBe(false);
    expect(result.current.isToggling).toBe(false);
    expect(result.current.error).toBeTruthy();
  });

  it('no ejecuta mutación si el usuario no tiene rol CLIENT', async () => {
    mockedUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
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

    const { result } = renderHook(() =>
      useFavorite('prof-123', { initialIsFavorite: false }),
    );

    await act(async () => {
      const outcome = await result.current.toggleFavorite();
      expect(outcome).toBe(false);
    });

    expect(mockedAddFavorite).not.toHaveBeenCalled();
    expect(mockedRemoveFavorite).not.toHaveBeenCalled();
    expect(result.current.isFavorite).toBe(false);
  });
});
