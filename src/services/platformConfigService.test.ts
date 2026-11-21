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

  it('guarda la tasa (sin mensaje: el aviso es automático) y devuelve la guardada', async () => {
    mockPut.mockResolvedValue({ data: { commissionRate: 0.125 } });

    await expect(platformConfigService.updateCommissionRate(0.125)).resolves.toBe(0.125);
    expect(mockPut).toHaveBeenCalledWith('/api/v1/admin/platform/commission-rate', {
      commissionRate: 0.125,
    });
  });

  it('traduce los errores del backend al guardar', async () => {
    mockPut.mockRejectedValueOnce(httpError(400));
    await expect(platformConfigService.updateCommissionRate(5)).rejects.toThrow(
      PLATFORM_CONFIG_ERROR_MESSAGES.BAD_REQUEST
    );

    mockPut.mockRejectedValueOnce(httpError(403));
    await expect(platformConfigService.updateCommissionRate(0.2)).rejects.toThrow(
      PLATFORM_CONFIG_ERROR_MESSAGES.FORBIDDEN
    );

    mockPut.mockRejectedValueOnce(new AxiosError('Network Error'));
    await expect(platformConfigService.updateCommissionRate(0.2)).rejects.toThrow(
      PLATFORM_CONFIG_ERROR_MESSAGES.NETWORK
    );
  });

  it('lista los planes premium del administrador', async () => {
    mockGet.mockResolvedValue({ data: [{ code: 'PRO' }] });

    await expect(platformConfigService.getPremiumPlans()).resolves.toEqual([{ code: 'PRO' }]);
    expect(mockGet).toHaveBeenCalledWith('/api/v1/admin/platform/subscription-plans');
  });

  it('guarda los precios de todos los planes juntos en una sola llamada', async () => {
    mockPut.mockResolvedValue({ data: [] });
    const prices = [
      { code: 'PRO', monthlyPrice: 12500, annualPrice: 125000 },
      { code: 'MAX', monthlyPrice: 20000, annualPrice: 200000 },
    ];

    await platformConfigService.updatePlanPrices(prices);

    expect(mockPut).toHaveBeenCalledTimes(1);
    expect(mockPut).toHaveBeenCalledWith('/api/v1/admin/platform/subscription-plans/prices', {
      plans: prices,
    });
  });

  it('traduce los errores al guardar los precios de los planes', async () => {
    mockPut.mockRejectedValueOnce(httpError(403));
    await expect(platformConfigService.updatePlanPrices([])).rejects.toThrow(
      PLATFORM_CONFIG_ERROR_MESSAGES.FORBIDDEN
    );
  });
});
