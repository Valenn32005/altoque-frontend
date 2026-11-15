import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { CLIENT_WORK_HISTORY_BASE_PATH, clientWorkHistoryRealService } from './clientWorkHistoryService';
import {
  CLIENT_WORK_HISTORY_ERROR_MESSAGES,
  ClientWorkHistoryApiError,
  type PagedClientWorkHistoryDTO,
} from '../types/clientWorkHistory';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);

const samplePage: PagedClientWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2072,
      title: 'Fuga de agua en cocina',
      description: 'La canilla pierde desde hace dos días.',
      professionalName: 'Carlos Gómez',
      status: 'COMPLETED',
      workDate: '2026-11-08',
      paymentId: 881,
    },
    {
      serviceRequestId: 2048,
      title: 'Limpieza profunda de depto',
      description: 'Limpieza integral post mudanza.',
      professionalName: 'Verónica Salas',
      status: 'COMPLETED',
      workDate: '2026-11-01',
      paymentId: null,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
};

describe('clientWorkHistoryRealService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getWorkHistory', () => {
    it('obtiene el listado paginado con parámetros por defecto y sin parámetro status', async () => {
      mockedGet.mockResolvedValueOnce({ data: samplePage });

      const result = await clientWorkHistoryRealService.getWorkHistory();

      expect(mockedGet).toHaveBeenCalledWith(CLIENT_WORK_HISTORY_BASE_PATH, {
        params: {
          page: 0,
          size: 20,
          from: undefined,
          to: undefined,
        },
      });
      expect(result).toEqual(samplePage);
    });

    it('pasa la paginación y el rango de fechas correctamente', async () => {
      mockedGet.mockResolvedValueOnce({ data: samplePage });

      const params = {
        page: 1,
        size: 10,
        from: '2026-11-01',
        to: '2026-11-30',
      };
      await clientWorkHistoryRealService.getWorkHistory(params);

      expect(mockedGet).toHaveBeenCalledWith(CLIENT_WORK_HISTORY_BASE_PATH, {
        params,
      });
    });

    it('lanza ClientWorkHistoryApiError con código UNKNOWN si la respuesta no coincide con el DTO', async () => {
      mockedGet.mockResolvedValueOnce({ data: { unexpected: 'shape' } });

      await expect(clientWorkHistoryRealService.getWorkHistory()).rejects.toThrow(
        ClientWorkHistoryApiError,
      );
    });

    it('mapea error 401 a UNAUTHORIZED con el mensaje del cliente', async () => {
      mockedGet.mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 401, data: { message: 'Unauthorized' } },
      });

      await expect(clientWorkHistoryRealService.getWorkHistory()).rejects.toThrow(
        CLIENT_WORK_HISTORY_ERROR_MESSAGES.UNAUTHORIZED,
      );
    });

    it('mapea 403 a FORBIDDEN con el mensaje del cliente', async () => {
      mockedGet.mockRejectedValueOnce({
        isAxiosError: true,
        response: { status: 403, data: { message: 'Forbidden' } },
      });

      await expect(clientWorkHistoryRealService.getWorkHistory()).rejects.toThrow(
        CLIENT_WORK_HISTORY_ERROR_MESSAGES.FORBIDDEN,
      );
    });

    it('mapea errores de red a NETWORK_ERROR', async () => {
      mockedGet.mockRejectedValueOnce({
        isAxiosError: true,
        code: 'ERR_NETWORK',
        message: 'Network Error',
      });

      const promise = clientWorkHistoryRealService.getWorkHistory();
      await expect(promise).rejects.toThrow(CLIENT_WORK_HISTORY_ERROR_MESSAGES.NETWORK_ERROR);
    });
  });
});
