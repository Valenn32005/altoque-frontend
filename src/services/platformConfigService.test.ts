import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import {
  PLATFORM_CONFIG_ERROR_MESSAGES,
  platformConfigService,
} from './platformConfigService';

vi.mock('./apiClient', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));

const mockGet = vi.mocked(apiClient.get);
const mockPut = vi.mocked(apiClient.put);

function httpError(status: number): AxiosError {
  return new AxiosError('error', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data: {},
  } as AxiosResponse);
}

describe('platformConfigService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lee la tasa de comisión vigente', async () => {
    mockGet.mockResolvedValue({ data: { commissionRate: 0.1 } });

    await expect(platformConfigService.getCommissionRate()).resolves.toBe(0.1);
    expect(mockGet).toHaveBeenCalledWith('/api/v1/platform/commission-rate');
  });

  it.each([{}, { commissionRate: '0.1' }, { commissionRate: 0 }, { commissionRate: 1.5 }, null])(
    'rechaza una respuesta sin tasa válida: %j',
    async (data) => {
      mockGet.mockResolvedValue({ data });

      await expect(platformConfigService.getCommissionRate()).rejects.toThrow(
        PLATFORM_CONFIG_ERROR_MESSAGES.LOAD
      );
    }
  );

  it('guarda la tasa con el mensaje para los profesionales y devuelve la guardada', async () => {
    mockPut.mockResolvedValue({ data: { commissionRate: 0.125 } });

    await expect(
      platformConfigService.updateCommissionRate(0.125, 'Ajuste por mejoras.')
    ).resolves.toBe(0.125);
    expect(mockPut).toHaveBeenCalledWith('/api/v1/admin/platform/commission-rate', {
      commissionRate: 0.125,
      professionalMessage: 'Ajuste por mejoras.',
    });
  });

  it('traduce los errores del backend al guardar', async () => {
    mockPut.mockRejectedValueOnce(httpError(400));
    await expect(platformConfigService.updateCommissionRate(5, 'Aviso.')).rejects.toThrow(
      PLATFORM_CONFIG_ERROR_MESSAGES.BAD_REQUEST
    );

    mockPut.mockRejectedValueOnce(httpError(403));
    await expect(platformConfigService.updateCommissionRate(0.2, 'Aviso.')).rejects.toThrow(
      PLATFORM_CONFIG_ERROR_MESSAGES.FORBIDDEN
    );

    mockPut.mockRejectedValueOnce(new AxiosError('Network Error'));
    await expect(platformConfigService.updateCommissionRate(0.2, 'Aviso.')).rejects.toThrow(
      PLATFORM_CONFIG_ERROR_MESSAGES.NETWORK
    );
  });
});
