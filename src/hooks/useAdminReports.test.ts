import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminReports, ADMIN_REPORTS_PAGE_SIZE } from './useAdminReports';
import type { AdminReportsFilterStatus } from '../components/admin/AdminReportsFilter';
import { adminService, AdminApiError } from '../services/adminService';
import { useAuth } from './useAuth';
import type { AdminReportsPageResponse } from '../types/admin';

vi.mock('../services/adminService', () => ({
  adminService: {
    getReports: vi.fn(),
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

describe('useAdminReports', () => {
  const mockLogout = vi.fn();

  const emptyResponse: AdminReportsPageResponse = {
    content: [],
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  };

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

  it('llama a adminService.getReports con tamaño de página 10 y status undefined para TODOS', async () => {
    vi.mocked(adminService.getReports).mockResolvedValueOnce(emptyResponse);

    const { result } = renderHook(() => useAdminReports('TODOS', 0));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(adminService.getReports).toHaveBeenCalledWith({
      status: undefined,
      page: 0,
      size: ADMIN_REPORTS_PAGE_SIZE,
    });
  });

  it('llama a adminService.getReports con el status seleccionado', async () => {
    vi.mocked(adminService.getReports).mockResolvedValueOnce(emptyResponse);

    const { result } = renderHook(() => useAdminReports('PENDIENTE', 1));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(adminService.getReports).toHaveBeenCalledWith({
      status: 'PENDIENTE',
      page: 1,
      size: ADMIN_REPORTS_PAGE_SIZE,
    });
  });

  it('vuelve a la página 0 cuando cambia el filtro', async () => {
    vi.mocked(adminService.getReports).mockResolvedValue(emptyResponse);

    const { result } = renderHook(() => useAdminReports());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      result.current.setPage(3);
    });

    await waitFor(() => {
      expect(result.current.page).toBe(3);
    });

    await act(async () => {
      result.current.setStatus('REVISADO');
    });

    await waitFor(() => {
      expect(result.current.status).toBe('REVISADO');
      expect(result.current.page).toBe(0);
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('descarta respuestas viejas evitando condiciones de carrera si el filtro cambia antes de resolver', async () => {
    let resolveFirst: (value: AdminReportsPageResponse) => void;
    const firstPromise = new Promise<AdminReportsPageResponse>((resolve) => {
      resolveFirst = resolve;
    });

    const secondResponse: AdminReportsPageResponse = {
      content: [
        {
          id: 99,
          reporter: { id: 10, fullName: 'Lucía', email: 'lucia@test.com' },
          reportedUser: { id: 20, fullName: 'Marcos', email: 'marcos@test.com' },
          status: 'DESESTIMADO',
          reasons: ['FRAUDE'],
          createdAt: '2026-11-03T10:00:00Z',
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
    };

    vi.mocked(adminService.getReports)
      .mockReturnValueOnce(firstPromise)
      .mockResolvedValueOnce(secondResponse);

    const { result, rerender } = renderHook(
      ({ status, page }: { status: AdminReportsFilterStatus; page: number }) =>
        useAdminReports(status, page),
      {
        initialProps: { status: 'PENDIENTE', page: 0 },
      },
    );

    expect(result.current.isLoading).toBe(true);

    // Cambiamos de filtro rápidamente a 'DESESTIMADO' antes de que resuelva el primero
    rerender({ status: 'DESESTIMADO', page: 0 });

    // Esperamos a que la segunda petición resuelva
    await waitFor(() => {
      expect(result.current.reports).toEqual(secondResponse.content);
    });

    // Ahora resolvemos la primera petición vieja
    await act(async () => {
      resolveFirst!({
        content: [
          {
            id: 1,
            reporter: { id: 2, fullName: 'Viejo', email: 'viejo@test.com' },
            reportedUser: { id: 3, fullName: 'Viejo2', email: 'viejo2@test.com' },
            status: 'PENDIENTE',
            reasons: ['OTRO'],
            createdAt: '2026-11-01T10:00:00Z',
          },
        ],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      });
    });

    // El estado DEBE seguir siendo el de la segunda respuesta (DESESTIMADO)
    expect(result.current.reports).toEqual(secondResponse.content);
    expect(result.current.reports[0].id).toBe(99);
  });

  it('maneja error 401 llamando a logout() y seteando mensaje de sesión expirada', async () => {
    const error401 = new AdminApiError('Token inválido', 'UNAUTHORIZED', 401);
    vi.mocked(adminService.getReports).mockRejectedValueOnce(error401);

    const { result } = renderHook(() => useAdminReports());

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
    vi.mocked(adminService.getReports).mockRejectedValueOnce(error403);

    const { result } = renderHook(() => useAdminReports());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockLogout).not.toHaveBeenCalled();
    expect(result.current.error).toBe('No tenés permisos de administrador.');
  });

  it('permite reintentar tras un fallo', async () => {
    vi.mocked(adminService.getReports)
      .mockRejectedValueOnce(new Error('Fallo de red'))
      .mockResolvedValueOnce(emptyResponse);

    const { result } = renderHook(() => useAdminReports());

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
  });
});
