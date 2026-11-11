import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { PROFESSIONAL_SETTLEMENTS_BASE_PATH, settlementRealService } from './settlementService';
import {
  SETTLEMENT_ERROR_MESSAGES,
  SettlementApiError,
  type ProfessionalSettlementItem,
} from '../types/settlement';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPut = vi.mocked(apiClient.put);

const transferred: ProfessionalSettlementItem = {
  id: 1,
  paymentId: 101,
  serviceRequestId: 45,
  serviceRequestTitle: 'Instalación de luminarias LED',
  grossAmount: 15000,
  commissionRate: 0.1,
  commissionAmount: 1500,
  netAmount: 13500,
  directChargeAmount: null,
  totalCollectedAmount: 13500,
  status: 'TRANSFERRED',
  destinationAccountType: 'CBU',
  destinationAccountIdentifier: '0170099220000067894512',
  transferReference: 'SIM-TRF-000001',
  transferredAt: '2026-11-10T12:00:00Z',
  createdAt: '2026-11-10T12:00:00Z',
};

const pending: ProfessionalSettlementItem = {
  ...transferred,
  id: 2,
  status: 'PENDING_TRANSFER',
  destinationAccountType: null,
  destinationAccountIdentifier: null,
  transferReference: null,
  transferredAt: null,
};

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: { status: number; data: unknown };
  request?: unknown;
}

function axiosError(status?: number, data?: unknown): MockAxiosError {
  const error = new Error('Axios error') as MockAxiosError;
  error.isAxiosError = true;
  if (status !== undefined) {
    error.response = { status, data };
  } else {
    error.request = {};
  }
  return error;
}

async function rejection(promise: Promise<unknown>): Promise<SettlementApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(SettlementApiError);
    return error as SettlementApiError;
  }
  throw new Error('La operación debía rechazar.');
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('settlementRealService.listSettlements', () => {
  it('devuelve liquidaciones transferidas y sin transferir con page=0 y size=10 por defecto', async () => {
    mockedGet.mockResolvedValueOnce({
      data: { content: [transferred, pending], page: 0, size: 10, totalElements: 2, totalPages: 1 },
    });

    const result = await settlementRealService.listSettlements();

    expect(result.content.map((s) => s.status)).toEqual(['TRANSFERRED', 'PENDING_TRANSFER']);
    expect(result.content[1].transferredAt).toBeNull();
    expect(mockedGet).toHaveBeenCalledWith(PROFESSIONAL_SETTLEMENTS_BASE_PATH, { params: { page: 0, size: 10 } });
  });

  it('envía página y tamaño pedidos', async () => {
    mockedGet.mockResolvedValueOnce({
      data: { content: [], page: 3, size: 25, totalElements: 0, totalPages: 0 },
    });

    await settlementRealService.listSettlements({ page: 3, size: 25 });

    expect(mockedGet).toHaveBeenCalledWith(PROFESSIONAL_SETTLEMENTS_BASE_PATH, { params: { page: 3, size: 25 } });
  });

  it('acepta una lista vacía', async () => {
    mockedGet.mockResolvedValueOnce({
      data: { content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 },
    });

    expect((await settlementRealService.listSettlements()).content).toEqual([]);
  });

  it('mapea 400, 401, 403 sin perfil, 500 y red', async () => {
    mockedGet.mockRejectedValueOnce(axiosError(400, { code: 'VALIDATION_ERROR', message: 'x', fields: [] }));
    expect((await rejection(settlementRealService.listSettlements({ size: 99 }))).code).toBe('VALIDATION_ERROR');

    mockedGet.mockRejectedValueOnce(axiosError(401, {}));
    expect((await rejection(settlementRealService.listSettlements())).code).toBe('UNAUTHORIZED');

    mockedGet.mockRejectedValueOnce(axiosError(403, { code: 'PROFESSIONAL_PROFILE_NOT_FOUND', message: 'x', fields: [] }));
    const profile = await rejection(settlementRealService.listSettlements());
    expect(profile.code).toBe('PROFESSIONAL_PROFILE_NOT_FOUND');
    expect(profile.message).toBe(SETTLEMENT_ERROR_MESSAGES.PROFESSIONAL_PROFILE_NOT_FOUND);

    mockedGet.mockRejectedValueOnce(axiosError(500, {}));
    expect((await rejection(settlementRealService.listSettlements())).code).toBe('SERVER_ERROR');

    mockedGet.mockRejectedValueOnce(axiosError());
    const network = await rejection(settlementRealService.listSettlements());
    expect(network.code).toBe('NETWORK_ERROR');
    expect(network.isNetworkError).toBe(true);
  });

  it('trata una respuesta con forma inesperada como error', async () => {
    mockedGet.mockResolvedValueOnce({ data: { content: [{ id: 'x' }] } });

    expect((await rejection(settlementRealService.listSettlements())).code).toBe('UNKNOWN');
  });

  describe('registerDirectCharge', () => {
    const result = {
      serviceRequestId: 45,
      directChargeAmount: 4500.5,
      platformNetAmount: 13500,
      totalCollectedAmount: 18000.5,
      updatedAt: '2026-11-10T12:00:00Z',
    };

    it('envía el monto por PUT al trabajo indicado y devuelve el total que informa el backend', async () => {
      mockedPut.mockResolvedValueOnce({ data: result });

      await expect(settlementRealService.registerDirectCharge(45, 4500.5)).resolves.toEqual(result);

      expect(mockedPut).toHaveBeenCalledWith(
        '/api/v1/professionals/me/service-requests/45/direct-charge',
        { amount: 4500.5 },
      );
    });

    it('un 400 se informa como monto inválido (no como error de paginación)', async () => {
      mockedPut.mockRejectedValueOnce(axiosError(400, { code: 'VALIDATION_ERROR', message: 'x' }));

      const error = await rejection(settlementRealService.registerDirectCharge(45, -1));

      expect(error.code).toBe('INVALID_AMOUNT');
      expect(error.message).toBe(SETTLEMENT_ERROR_MESSAGES.INVALID_AMOUNT);
    });

    it('un 409 SERVICE_NOT_FINISHED conserva su código y su mensaje', async () => {
      mockedPut.mockRejectedValueOnce(
        axiosError(409, { code: 'SERVICE_NOT_FINISHED', message: 'El trabajo no está finalizado.' }),
      );

      const error = await rejection(settlementRealService.registerDirectCharge(45, 100));

      expect(error.code).toBe('SERVICE_NOT_FINISHED');
      expect(error.message).toBe(SETTLEMENT_ERROR_MESSAGES.SERVICE_NOT_FINISHED);
    });

    it('un 404 se informa como trabajo no encontrado', async () => {
      mockedPut.mockRejectedValueOnce(axiosError(404, {}));

      const error = await rejection(settlementRealService.registerDirectCharge(999, 100));

      expect(error.code).toBe('RESOURCE_NOT_FOUND');
    });

    it('una respuesta con formato inesperado es un error desconocido', async () => {
      mockedPut.mockResolvedValueOnce({ data: { serviceRequestId: 45 } });

      const error = await rejection(settlementRealService.registerDirectCharge(45, 100));

      expect(error.code).toBe('UNKNOWN');
    });
  });
});
