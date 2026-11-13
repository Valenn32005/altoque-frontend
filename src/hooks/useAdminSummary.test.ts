import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminSummary, ADMIN_SUMMARY_POLL_INTERVAL_MS } from './useAdminSummary';
import { adminService, AdminApiError } from '../services/adminService';
import { useAuth } from './useAuth';

vi.mock('../services/adminService', () => ({
  adminService: {
    getSummary: vi.fn(),
  },
  AdminApiError: class extends Error {
    readonly code: string;
    readonly status?: number;
    constructor(message: string, code: string, status?: number) {
      super(message);
      this.name = 'AdminApiError';
      this.code = code;
      this.status = status;
    }
  },
}));

vi.mock('./useAuth', () => ({
  useAuth: vi.fn(),
}));

describe('useAdminSummary', () => {
  const mockLogout = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 1,
        fullName: 'Admin',
        email: 'admin@altoque.com',
        role: 'ADMIN',
        profilePhotoUrl: null,
        token: 'token-admin',
        authenticatedAt: Date.now(),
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
      logout: mockLogout,
    });
  });

  it('carga exitosamente el resumen al montar', async () => {
    const mockSummary = {
      totalClients: 42,
      totalProfessionals: 18,
      pendingReports: 3,
      publishedRequests: 30,
      completedJobs: 12,
      transactedVolume: 150000,
    };
    vi.mocked(adminService.getSummary).mockResolvedValueOnce(mockSummary);

    const { result } = renderHook(() => useAdminSummary());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.summary).toEqual(mockSummary);
    expect(result.current.error).toBeNull();
  });

  it('maneja error 401 llamando a logout() y guardando el mensaje de sesión expirada', async () => {
    const error401 = new AdminApiError('Token inválido', 'UNAUTHORIZED', 401);
    vi.mocked(adminService.getSummary).mockRejectedValueOnce(error401);

    const { result } = renderHook(() => useAdminSummary());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe(
      'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
    );
  });

  it('maneja error 403 con mensaje de permisos insuficientes', async () => {
    const error403 = new AdminApiError('Acceso denegado', 'FORBIDDEN', 403);
    vi.mocked(adminService.getSummary).mockRejectedValueOnce(error403);

    const { result } = renderHook(() => useAdminSummary());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockLogout).not.toHaveBeenCalled();
    expect(result.current.error).toBe('No tenés permisos de administrador.');
  });

  it('refresca las métricas automáticamente cada 30s sin mostrar el spinner', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const base = {
        totalClients: 1,
        totalProfessionals: 1,
        pendingReports: 0,
        publishedRequests: 1,
        completedJobs: 1,
        transactedVolume: 10,
      };
      vi.mocked(adminService.getSummary)
        .mockResolvedValueOnce(base)
        .mockResolvedValueOnce({ ...base, totalClients: 2 });

      const { result } = renderHook(() => useAdminSummary());
      await waitFor(() => expect(result.current.summary?.totalClients).toBe(1));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(ADMIN_SUMMARY_POLL_INTERVAL_MS);
      });

      expect(adminService.getSummary).toHaveBeenCalledTimes(2);
      expect(result.current.summary?.totalClients).toBe(2);
      expect(result.current.isLoading).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('permite reintentar tras un error', async () => {
    vi.mocked(adminService.getSummary)
      .mockRejectedValueOnce(new Error('Fallo de red'))
      .mockResolvedValueOnce({
        totalClients: 10,
        totalProfessionals: 5,
        pendingReports: 0,
        publishedRequests: 30,
        completedJobs: 12,
        transactedVolume: 150000,
      });

    const { result } = renderHook(() => useAdminSummary());

    await waitFor(() => {
      expect(result.current.error).toBe('Fallo de red');
    });

    await act(async () => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.summary?.totalClients).toBe(10);
  });

  it('evita actualizar estado tras desmontar el componente', async () => {
    let resolvePromise: (value: unknown) => void;
    const delayedPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    vi.mocked(adminService.getSummary).mockReturnValueOnce(delayedPromise as never);

    const { unmount } = renderHook(() => useAdminSummary());
    unmount();

    await act(async () => {
      resolvePromise!({ totalClients: 1, totalProfessionals: 1, pendingReports: 0, publishedRequests: 30, completedJobs: 12, transactedVolume: 150000 });
    });

    // Sin warning de React sobre setState en componente desmontado
  });
});
