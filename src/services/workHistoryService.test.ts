import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import {
  WORK_FINANCIAL_SUMMARY_BASE_PATH,
  WORK_HISTORY_BASE_PATH,
  workHistoryRealService,
} from './workHistoryService';
import {
  WORK_HISTORY_ERROR_MESSAGES,
  WorkHistoryApiError,
  type PagedProfessionalWorkHistoryDTO,
  type WorkFinancialSummaryDTO,
} from '../types/workHistory';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);

const samplePage: PagedProfessionalWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2072,
      title: 'Instalación de grifería',
      description: 'Colocación de grifería monocomando en cocina.',
      clientName: 'Martín Ríos',
      status: 'HIRED',
      workDate: '2026-11-13',
      hasFinancialSummary: true,
    },
    {
      serviceRequestId: 2045,
      title: 'Cambio de válvula de agua',
      description: 'Reemplazo de válvula y ajuste de presión.',
      clientName: 'Ana López',
      status: 'COMPLETED',
      workDate: '2026-11-10',
      hasFinancialSummary: true,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
};

const sampleSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2045,
  status: 'COMPLETED',
  visitCharge: 8000,
  settlement: {
    netAmount: 52000,
    status: 'TRANSFERRED',
    transferredAt: '2026-11-10T14:30:00Z',
  },
  directChargeAmount: null,
  totalCharged: 60000,
};

const closedSummary: WorkFinancialSummaryDTO = {
  serviceRequestId: 2016,
  status: 'CLOSED',
  visitCharge: 5000,
  settlement: {
    netAmount: 40000,
    status: 'TRANSFERRED',
    transferredAt: '2026-11-07T12:00:00Z',
  },
  directChargeAmount: null,
  totalCharged: 45000,
};

describe('workHistoryRealService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getWorkHistory', () => {
    it('obtiene el listado paginado con parámetros por defecto', async () => {
      mockedGet.mockResolvedValueOnce({ data: samplePage });

      const result = await workHistoryRealService.getWorkHistory();

      expect(mockedGet).toHaveBeenCalledWith(WORK_HISTORY_BASE_PATH, {
        params: {
          page: 0,
          size: 20,
          status: undefined,
          from: undefined,
          to: undefined,
        },
      });
      expect(result).toEqual(samplePage);
    });

    it('pasa filtros de estado y rango de fechas correctamente', async () => {
      mockedGet.mockResolvedValueOnce({ data: samplePage });

      const params = {
        page: 1,
        size: 10,
        status: 'COMPLETED' as const,
        from: '2026-11-01',
        to: '2026-11-30',
      };
      await workHistoryRealService.getWorkHistory(params);

      expect(mockedGet).toHaveBeenCalledWith(WORK_HISTORY_BASE_PATH, {
        params,
      });
    });

    it('lanza WorkHistoryApiError con código UNKNOWN si la respuesta no coincide con el DTO', async () => {
      mockedGet.mockResolvedValueOnce({ data: { unexpected: 'shape' } });

      await expect(workHistoryRealService.getWorkHistory()).rejects.toThrow(
        WorkHistoryApiError,
      );
    });

    it('mapea error 401 a UNAUTHORIZED', async () => {
      mockedGet.mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 401, data: { message: 'Unauthorized' } },
      });

      await expect(workHistoryRealService.getWorkHistory()).rejects.toThrow(
        WORK_HISTORY_ERROR_MESSAGES.UNAUTHORIZED,
      );
    });

    it('mapea errores de red a NETWORK_ERROR', async () => {
      mockedGet.mockRejectedValueOnce({
        isAxiosError: true,
        code: 'ERR_NETWORK',
        message: 'Network Error',
      });

      const promise = workHistoryRealService.getWorkHistory();
      await expect(promise).rejects.toThrow(WORK_HISTORY_ERROR_MESSAGES.NETWORK_ERROR);
    });
  });

  describe('getFinancialSummary', () => {
    it('obtiene el resumen financiero de un servicio por su id', async () => {
      mockedGet.mockResolvedValueOnce({ data: sampleSummary });

      const result = await workHistoryRealService.getFinancialSummary(2045);

      expect(mockedGet).toHaveBeenCalledWith(
        `${WORK_FINANCIAL_SUMMARY_BASE_PATH}/2045/financial-summary`,
      );
      expect(result).toEqual(sampleSummary);
    });

    it('acepta el resumen financiero de un trabajo CLOSED (pago liberado) — Enmienda 2', async () => {
      mockedGet.mockResolvedValueOnce({ data: closedSummary });

      const result = await workHistoryRealService.getFinancialSummary(2016);

      expect(result).toEqual(closedSummary);
    });

    it('acepta el resumen financiero con paymentStatus (Enmienda 3, 2026-11-15)', async () => {
      const pendingSummary: WorkFinancialSummaryDTO = {
        serviceRequestId: 2045,
        status: 'COMPLETED',
        visitCharge: null,
        settlement: null,
        directChargeAmount: null,
        totalCharged: 0,
        paymentStatus: 'PENDING_RELEASE',
      };
      mockedGet.mockResolvedValueOnce({ data: pendingSummary });

      const result = await workHistoryRealService.getFinancialSummary(2045);

      expect(result).toEqual(pendingSummary);
      expect(result.paymentStatus).toBe('PENDING_RELEASE');
    });

    it('mapea 404 a RESOURCE_NOT_FOUND', async () => {
      mockedGet.mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 404, data: { message: 'Not Found' } },
      });

      await expect(workHistoryRealService.getFinancialSummary(9999)).rejects.toThrow(
        WORK_HISTORY_ERROR_MESSAGES.RESOURCE_NOT_FOUND,
      );
    });
  });
});
