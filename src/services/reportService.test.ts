import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import apiClient from './apiClient';
import {
  buildReportFormData,
  reportService,
  REPORT_ERROR_MESSAGES,
} from './reportService';
import type { CreateReportPayload, ReportSummaryResponse } from '../types/reports';

vi.mock('./apiClient', () => ({
  default: {
    post: vi.fn(),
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

describe('reportService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('buildReportFormData', () => {
    it('construye FormData con reportedClientId y motivos repetidos', () => {
      const payload: CreateReportPayload = {
        reportedClientId: 10,
        reasons: ['FRAUDE', 'COMPORTAMIENTO_INADECUADO'],
        description: '  Detalle con espacios  ',
      };

      const formData = buildReportFormData(payload);

      expect(formData.get('reportedClientId')).toBe('10');
      expect(formData.get('reportedProfessionalId')).toBeNull();
      expect(formData.getAll('reasons')).toEqual(['FRAUDE', 'COMPORTAMIENTO_INADECUADO']);
      expect(formData.get('description')).toBe('Detalle con espacios');
      expect(formData.getAll('files')).toEqual([]);
    });

    it('construye FormData con reportedProfessionalId y archivos adjuntos', () => {
      const file1 = new File(['a'], 'foto1.jpg', { type: 'image/jpeg' });
      const file2 = new File(['b'], 'foto2.png', { type: 'image/png' });

      const payload: CreateReportPayload = {
        reportedProfessionalId: 'uuid-pro-123',
        reasons: ['INCUMPLIMIENTO'],
        description: '',
        files: [file1, file2],
      };

      const formData = buildReportFormData(payload);

      expect(formData.get('reportedProfessionalId')).toBe('uuid-pro-123');
      expect(formData.get('reportedClientId')).toBeNull();
      expect(formData.getAll('reasons')).toEqual(['INCUMPLIMIENTO']);
      expect(formData.get('description')).toBeNull();
      expect(formData.getAll('files')).toHaveLength(2);
    });

    it('omite el campo description cuando solo contiene espacios en blanco', () => {
      const payload: CreateReportPayload = {
        reportedClientId: 5,
        reasons: ['OTRO'],
        description: '    ',
      };

      const formData = buildReportFormData(payload);
      expect(formData.get('description')).toBeNull();
    });
  });

  describe('createReport', () => {
    const mockSuccessResponse: ReportSummaryResponse = {
      id: 1,
      reporterId: 12,
      reportedUserId: 45,
      status: 'PENDIENTE',
      reasons: ['FRAUDE'],
      description: 'Prueba',
      evidenceCount: 1,
      createdAt: '2026-11-02T23:00:00Z',
    };

    it('envía la petición multipart a /api/v1/reports con timeout de 60s y devuelve el resultado', async () => {
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: mockSuccessResponse,
      });

      const payload: CreateReportPayload = {
        reportedClientId: 45,
        reasons: ['FRAUDE'],
        description: 'Prueba',
      };

      const result = await reportService.createReport(payload);

      expect(apiClient.post).toHaveBeenCalledTimes(1);
      const [url, formData, config] = vi.mocked(apiClient.post).mock.calls[0];

      expect(url).toBe('/api/v1/reports');
      expect(formData).toBeInstanceOf(FormData);
      expect((formData as FormData).get('reportedClientId')).toBe('45');
      expect(config?.timeout).toBe(60000);
      expect(config?.headers?.['Content-Type']).toBe('multipart/form-data');
      expect(result).toEqual(mockSuccessResponse);
    });

    it('mapea error 409 REPORT_ALREADY_EXISTS al mensaje específico en español', async () => {
      const axiosError = buildAxiosError(409, {
        code: 'REPORT_ALREADY_EXISTS',
        message: 'A previous report exists between users',
      });

      vi.mocked(apiClient.post).mockRejectedValueOnce(axiosError);

      await expect(
        reportService.createReport({
          reportedClientId: 45,
          reasons: ['FRAUDE'],
        }),
      ).rejects.toMatchObject({
        name: 'ReportApiError',
        code: 'REPORT_ALREADY_EXISTS',
        message: 'Ya reportaste a este usuario.',
        status: 409,
      });
    });

    it.each([
      ['CANNOT_REPORT_SELF', 400, 'No podés reportar tu propia cuenta.'],
      ['CANNOT_REPORT_ADMIN', 400, 'No es posible reportar a un administrador.'],
      ['INVALID_REPORT_TARGET', 400, 'No se especificó un destinatario válido para el reporte.'],
      [
        'DESCRIPTION_REQUIRED_FOR_OTHER',
        400,
        'La descripción es obligatoria cuando se selecciona "Otro motivo".',
      ],
      ['INVALID_IMAGE_FORMAT', 400, 'Formato no válido. Solo se admiten archivos JPG, PNG o WEBP.'],
      ['IMAGE_TOO_LARGE', 400, 'Una de las imágenes supera el tamaño máximo permitido de 5 MB.'],
      ['USER_NOT_FOUND', 404, 'El usuario reportado no existe o fue dado de baja.'],
    ] as const)(
      'mapea código de error backend %s al mensaje correspondiente',
      async (code, status, expectedMessage) => {
        const axiosError = buildAxiosError(status, { code });

        vi.mocked(apiClient.post).mockRejectedValueOnce(axiosError);

        await expect(
          reportService.createReport({
            reportedClientId: 45,
            reasons: ['FRAUDE'],
          }),
        ).rejects.toMatchObject({
          code,
          message: expectedMessage,
          status,
        });
      },
    );

    it('mapea status 401 a UNAUTHORIZED con mensaje de sesión expirada', async () => {
      const axiosError = buildAxiosError(401, {});

      vi.mocked(apiClient.post).mockRejectedValueOnce(axiosError);

      await expect(
        reportService.createReport({
          reportedClientId: 45,
          reasons: ['FRAUDE'],
        }),
      ).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        message: REPORT_ERROR_MESSAGES.UNAUTHORIZED,
        status: 401,
      });
    });

    it('mapea status 403 a FORBIDDEN', async () => {
      const axiosError = buildAxiosError(403, {});

      vi.mocked(apiClient.post).mockRejectedValueOnce(axiosError);

      await expect(
        reportService.createReport({
          reportedClientId: 45,
          reasons: ['FRAUDE'],
        }),
      ).rejects.toMatchObject({
        code: 'FORBIDDEN',
        message: REPORT_ERROR_MESSAGES.FORBIDDEN,
        status: 403,
      });
    });

    it('mapea error de red (sin response) a NETWORK_ERROR', async () => {
      const networkError = buildAxiosError(undefined);

      vi.mocked(apiClient.post).mockRejectedValueOnce(networkError);

      await expect(
        reportService.createReport({
          reportedClientId: 45,
          reasons: ['FRAUDE'],
        }),
      ).rejects.toMatchObject({
        code: 'NETWORK_ERROR',
        message: REPORT_ERROR_MESSAGES.NETWORK_ERROR,
        isNetworkError: true,
      });
    });

    it('mapea error 500 del servidor a SERVER_ERROR', async () => {
      const serverError = buildAxiosError(500, {});

      vi.mocked(apiClient.post).mockRejectedValueOnce(serverError);

      await expect(
        reportService.createReport({
          reportedClientId: 45,
          reasons: ['FRAUDE'],
        }),
      ).rejects.toMatchObject({
        code: 'SERVER_ERROR',
        message: REPORT_ERROR_MESSAGES.SERVER_ERROR,
        status: 500,
      });
    });
  });
});
