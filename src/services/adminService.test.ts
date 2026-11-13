import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import apiClient from './apiClient';
import {
  adminService,
  ADMIN_ERROR_MESSAGES,
} from './adminService';
import type {
  AdminDashboardSummary,
  AdminReportDetail,
  AdminReportsPageResponse,
  ApplySanctionRequest,
  RevokeSanctionResponse,
  SanctionResponse,
  UpdateReportStatusResponse,
} from '../types/admin';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

const dummyConfig = {} as InternalAxiosRequestConfig;

function buildAxiosError(status?: number, data?: unknown): AxiosError {
  const error = new AxiosError(status ? `Request failed with status code ${status}` : 'Network Error');
  if (status !== undefined) {
    error.response = {
      status,
      statusText: String(status),
      data,
      headers: {},
      config: dummyConfig,
    };
  }
  return error;
}

describe('adminService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getSummary', () => {
    it('obtiene el resumen de métricas operativas', async () => {
      const mockSummary: AdminDashboardSummary = {
        totalClients: 150,
        totalProfessionals: 85,
        pendingReports: 12,
        publishedRequests: 30,
        completedJobs: 12,
        transactedVolume: 150000,
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockSummary });

      const result = await adminService.getSummary();

      expect(apiClient.get).toHaveBeenCalledWith('/api/v1/admin/dashboard/summary');
      expect(result).toEqual(mockSummary);
    });
  });

  describe('getReports', () => {
    it('obtiene el listado sin parámetros de query', async () => {
      const mockPage: AdminReportsPageResponse = {
        content: [],
        page: 0,
        size: 20,
        totalElements: 0,
        totalPages: 0,
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockPage });

      const result = await adminService.getReports();

      expect(apiClient.get).toHaveBeenCalledWith('/api/v1/admin/reports');
      expect(result).toEqual(mockPage);
    });

    it('construye la query string con status, page y size', async () => {
      const mockPage: AdminReportsPageResponse = {
        content: [],
        page: 2,
        size: 10,
        totalElements: 25,
        totalPages: 3,
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockPage });

      const result = await adminService.getReports({
        status: 'PENDIENTE',
        page: 2,
        size: 10,
      });

      expect(apiClient.get).toHaveBeenCalledWith(
        '/api/v1/admin/reports?status=PENDIENTE&page=2&size=10',
      );
      expect(result).toEqual(mockPage);
    });
  });

  describe('getReport', () => {
    it('obtiene el detalle de un reporte por ID', async () => {
      const mockDetail: AdminReportDetail = {
        id: 1,
        reporter: { id: 12, fullName: 'Juan Perez', email: 'juan@example.com' },
        reportedUser: { id: 45, fullName: 'Carlos Lopez', email: 'carlos@example.com' },
        activeSanction: null,
        status: 'PENDIENTE',
        reasons: ['FRAUDE'],
        description: 'Detalle',
        evidences: [],
        createdAt: '2026-11-02T22:00:00Z',
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockDetail });

      const result = await adminService.getReport(1);

      expect(apiClient.get).toHaveBeenCalledWith('/api/v1/admin/reports/1');
      expect(result).toEqual(mockDetail);
    });
  });

  describe('getEvidenceBlob', () => {
    it('descarga la evidencia fotográfica como Blob con timeout de 60s', async () => {
      const mockBlob = new Blob(['mock binary image'], { type: 'image/png' });

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockBlob });

      const result = await adminService.getEvidenceBlob(1, 10);

      expect(apiClient.get).toHaveBeenCalledWith(
        '/api/v1/admin/reports/1/evidences/10',
        { responseType: 'blob', timeout: 60000 },
      );
      expect(result).toBe(mockBlob);
    });
  });

  describe('updateReportStatus', () => {
    it('actualiza el estado de un reporte mediante PATCH', async () => {
      const mockResponse: UpdateReportStatusResponse = {
        id: 1,
        status: 'REVISADO',
        updatedAt: '2026-11-02T23:15:00Z',
      };

      vi.mocked(apiClient.patch).mockResolvedValueOnce({ data: mockResponse });

      const result = await adminService.updateReportStatus(1, 'REVISADO');

      expect(apiClient.patch).toHaveBeenCalledWith('/api/v1/admin/reports/1/status', {
        status: 'REVISADO',
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('applySanction', () => {
    it('despacha la solicitud de sanción para un usuario', async () => {
      const request: ApplySanctionRequest = {
        sanctionType: 'RESTRICCION',
        reason: 'Incumplimiento reiterado',
        originReportId: 1,
        durationDays: 15,
      };

      const mockResponse: SanctionResponse = {
        id: 5,
        userId: 45,
        adminId: 2,
        originReportId: 1,
        sanctionType: 'RESTRICCION',
        reason: 'Incumplimiento reiterado',
        endsAt: '2026-12-17T23:15:00Z',
        createdAt: '2026-11-02T23:15:00Z',
        revokedAt: null,
      };

      vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockResponse });

      const result = await adminService.applySanction(45, request);

      expect(apiClient.post).toHaveBeenCalledWith(
        '/api/v1/admin/users/45/sanctions',
        request,
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('revokeSanction', () => {
    it('revoca anticipadamente una sanción activa', async () => {
      const mockResponse: RevokeSanctionResponse = {
        id: 5,
        userId: 45,
        sanctionType: 'RESTRICCION',
        revokedAt: '2026-11-02T23:20:00Z',
        revokedBy: 2,
      };

      vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockResponse });

      const result = await adminService.revokeSanction(5);

      expect(apiClient.post).toHaveBeenCalledWith('/api/v1/admin/sanctions/5/revoke');
      expect(result).toEqual(mockResponse);
    });
  });

  describe('Mapeo de errores en adminService', () => {
    it.each([
      ['CANNOT_SANCTION_SELF', 400, 'No podés sancionar tu propia cuenta.'],
      ['INVALID_SANCTION_DURATION', 400, 'La duración de la restricción debe ser mayor a 0.'],
      ['CANNOT_SANCTION_ADMIN', 403, 'No se puede sancionar a una cuenta con rol Administrador.'],
      ['USER_NOT_FOUND', 404, 'El usuario no fue encontrado.'],
      ['SANCTION_NOT_FOUND', 404, 'La sanción no existe o ya fue revocada.'],
      ['INVALID_STATUS_TRANSITION', 400, 'El reporte ya fue procesado y no puede modificarse.'],
    ] as const)(
      'mapea código backend %s al mensaje correspondiente',
      async (code, status, expectedMessage) => {
        const error = buildAxiosError(status, { code });

        vi.mocked(apiClient.post).mockRejectedValueOnce(error);

        await expect(
          adminService.applySanction(45, { sanctionType: 'BAN', reason: 'Test' }),
        ).rejects.toMatchObject({
          name: 'AdminApiError',
          code,
          message: expectedMessage,
          status,
        });
      },
    );

    it('mapea status 401 a UNAUTHORIZED', async () => {
      const error = buildAxiosError(401, {});

      vi.mocked(apiClient.get).mockRejectedValueOnce(error);

      await expect(adminService.getSummary()).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        message: ADMIN_ERROR_MESSAGES.UNAUTHORIZED,
        status: 401,
      });
    });

    it('mapea status 403 a FORBIDDEN', async () => {
      const error = buildAxiosError(403, {});

      vi.mocked(apiClient.get).mockRejectedValueOnce(error);

      await expect(adminService.getSummary()).rejects.toMatchObject({
        code: 'FORBIDDEN',
        message: ADMIN_ERROR_MESSAGES.FORBIDDEN,
        status: 403,
      });
    });

    it('mapea status 404 sin código a NOT_FOUND', async () => {
      const error = buildAxiosError(404, {});

      vi.mocked(apiClient.get).mockRejectedValueOnce(error);

      await expect(adminService.getReport(999)).rejects.toMatchObject({
        code: 'NOT_FOUND',
        message: ADMIN_ERROR_MESSAGES.NOT_FOUND,
        status: 404,
      });
    });

    it('mapea error de red sin respuesta a NETWORK_ERROR', async () => {
      const error = buildAxiosError(undefined);

      vi.mocked(apiClient.get).mockRejectedValueOnce(error);

      await expect(adminService.getSummary()).rejects.toMatchObject({
        code: 'NETWORK_ERROR',
        message: ADMIN_ERROR_MESSAGES.NETWORK_ERROR,
        isNetworkError: true,
      });
    });

    it('mapea error 500 a SERVER_ERROR', async () => {
      const error = buildAxiosError(500, {});

      vi.mocked(apiClient.get).mockRejectedValueOnce(error);

      await expect(adminService.getSummary()).rejects.toMatchObject({
        code: 'SERVER_ERROR',
        message: ADMIN_ERROR_MESSAGES.SERVER_ERROR,
        status: 500,
      });
    });
  });
});
