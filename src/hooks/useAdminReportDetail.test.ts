import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminReportDetail } from './useAdminReportDetail';
import { adminService, AdminApiError } from '../services/adminService';
import { useAuth } from './useAuth';
import type { AdminReportDetail } from '../types/admin';

vi.mock('../services/adminService', () => ({
  adminService: {
    getReport: vi.fn(),
    updateReportStatus: vi.fn(),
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

describe('useAdminReportDetail', () => {
  const mockLogout = vi.fn();

  const mockDetail: AdminReportDetail = {
    id: 1,
    reporter: { id: 10, fullName: 'Ana Rep', email: 'ana@rep.com' },
    reportedUser: { id: 20, fullName: 'Carlos Rep', email: 'carlos@rep.com', role: 'CLIENT' },
    activeSanction: null,
    status: 'PENDIENTE',
    reasons: ['FRAUDE'],
    description: 'Descripción del reporte...',
    evidences: [],
    createdAt: '2026-11-03T10:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 99,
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

  it('carga exitosamente el detalle del reporte', async () => {
    vi.mocked(adminService.getReport).mockResolvedValueOnce(mockDetail);

    const { result } = renderHook(() => useAdminReportDetail(1));

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.report).toEqual(mockDetail);
    expect(result.current.error).toBeNull();
  });

  it('maneja error 404 mostrando "Reporte no encontrado"', async () => {
    const error404 = new AdminApiError('Not found', 'NOT_FOUND', 404);
    vi.mocked(adminService.getReport).mockRejectedValueOnce(error404);

    const { result } = renderHook(() => useAdminReportDetail(999));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('Reporte no encontrado');
    expect(result.current.report).toBeNull();
  });

  it('maneja error 401 cerrando sesión con logout()', async () => {
    const error401 = new AdminApiError('Unauthorized', 'UNAUTHORIZED', 401);
    vi.mocked(adminService.getReport).mockRejectedValueOnce(error401);

    const { result } = renderHook(() => useAdminReportDetail(1));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe(
      'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
    );
  });

  it('maneja error 403 con mensaje de permisos insuficientes', async () => {
    const error403 = new AdminApiError('Forbidden', 'FORBIDDEN', 403);
    vi.mocked(adminService.getReport).mockRejectedValueOnce(error403);

    const { result } = renderHook(() => useAdminReportDetail(1));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBe('No tenés permisos de administrador.');
  });

  it('descarta respuestas viejas ante cambios rápidos de reportId evitando condiciones de carrera', async () => {
    let resolveFirst: (value: AdminReportDetail) => void;
    const firstPromise = new Promise<AdminReportDetail>((resolve) => {
      resolveFirst = resolve;
    });

    const secondDetail = { ...mockDetail, id: 2 };

    vi.mocked(adminService.getReport)
      .mockReturnValueOnce(firstPromise)
      .mockResolvedValueOnce(secondDetail);

    const { result, rerender } = renderHook(({ id }) => useAdminReportDetail(id), {
      initialProps: { id: 1 },
    });

    rerender({ id: 2 });

    await waitFor(() => {
      expect(result.current.report?.id).toBe(2);
    });

    // Resolver la primera promesa vieja
    await act(async () => {
      resolveFirst!({ ...mockDetail, id: 1 });
    });

    // Debe conservar el detalle del id 2
    expect(result.current.report?.id).toBe(2);
  });

  it('actualiza el estado del reporte con updateStatus', async () => {
    vi.mocked(adminService.getReport).mockResolvedValueOnce(mockDetail);
    vi.mocked(adminService.updateReportStatus).mockResolvedValueOnce({
      id: 1,
      status: 'REVISADO',
      updatedAt: '2026-11-03T12:00:00Z',
    });

    const { result } = renderHook(() => useAdminReportDetail(1));

    await waitFor(() => {
      expect(result.current.report?.status).toBe('PENDIENTE');
    });

    await act(async () => {
      await result.current.updateStatus('REVISADO');
    });

    expect(adminService.updateReportStatus).toHaveBeenCalledWith(1, 'REVISADO');
    expect(result.current.report?.status).toBe('REVISADO');
  });
});
