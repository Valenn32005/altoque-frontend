import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { bankAccountRealService, PROFESSIONAL_BANK_ACCOUNT_PATH } from './bankAccountService';
import {
  BANK_ACCOUNT_ERROR_MESSAGES,
  BankAccountApiError,
  type ProfessionalBankAccount,
  type SaveBankAccountRequest,
} from '../types/bankAccount';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPut = vi.mocked(apiClient.put);

const account: ProfessionalBankAccount = {
  accountType: 'CBU',
  accountIdentifier: '0170099220000067894512',
  holderName: 'Carlos Gomez',
  holderCuit: '20-******45-3',
  isVerified: true,
  updatedAt: '2026-11-08T16:00:00Z',
};

const request: SaveBankAccountRequest = {
  accountType: 'CBU',
  accountIdentifier: '0170099220000067894512',
  holderName: 'Carlos Gomez',
  holderCuit: '20245678453',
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

async function rejection(promise: Promise<unknown>): Promise<BankAccountApiError> {
  try {
    await promise;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(BankAccountApiError);
    return error as BankAccountApiError;
  }
  throw new Error('La operación debía rechazar.');
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('bankAccountRealService.getBankAccount', () => {
  it('devuelve la cuenta con el CUIT enmascarado', async () => {
    mockedGet.mockResolvedValueOnce({ status: 200, data: account });

    const result = await bankAccountRealService.getBankAccount();

    expect(result).toEqual(account);
    expect(result?.holderCuit).toBe('20-******45-3');
    expect(mockedGet).toHaveBeenCalledWith(PROFESSIONAL_BANK_ACCOUNT_PATH);
  });

  it('devuelve null cuando el backend responde 204 sin contenido', async () => {
    mockedGet.mockResolvedValueOnce({ status: 204, data: '' });

    expect(await bankAccountRealService.getBankAccount()).toBeNull();
  });

  it('mapea 403 PROFESSIONAL_PROFILE_NOT_FOUND', async () => {
    mockedGet.mockRejectedValueOnce(
      axiosError(403, { code: 'PROFESSIONAL_PROFILE_NOT_FOUND', message: 'sin perfil', fields: [] }),
    );

    const error = await rejection(bankAccountRealService.getBankAccount());

    expect(error.code).toBe('PROFESSIONAL_PROFILE_NOT_FOUND');
    expect(error.message).toBe(BANK_ACCOUNT_ERROR_MESSAGES.PROFESSIONAL_PROFILE_NOT_FOUND);
  });

  it('mapea 401, 500 y error de red', async () => {
    mockedGet.mockRejectedValueOnce(axiosError(401, {}));
    expect((await rejection(bankAccountRealService.getBankAccount())).code).toBe('UNAUTHORIZED');

    mockedGet.mockRejectedValueOnce(axiosError(500, {}));
    expect((await rejection(bankAccountRealService.getBankAccount())).code).toBe('SERVER_ERROR');

    mockedGet.mockRejectedValueOnce(axiosError());
    const network = await rejection(bankAccountRealService.getBankAccount());
    expect(network.code).toBe('NETWORK_ERROR');
    expect(network.isNetworkError).toBe(true);
  });

  it('trata una respuesta con forma inesperada como error', async () => {
    mockedGet.mockResolvedValueOnce({ status: 200, data: { accountType: 'XX' } });

    expect((await rejection(bankAccountRealService.getBankAccount())).code).toBe('UNKNOWN');
  });
});

describe('bankAccountRealService.updateBankAccount', () => {
  it('envía los cuatro campos y devuelve transferredPendingCount', async () => {
    mockedPut.mockResolvedValueOnce({ data: { ...account, transferredPendingCount: 2 } });

    const result = await bankAccountRealService.updateBankAccount(request);

    expect(result.transferredPendingCount).toBe(2);
    expect(result.holderCuit).toBe('20-******45-3');
    expect(mockedPut).toHaveBeenCalledWith(PROFESSIONAL_BANK_ACCOUNT_PATH, request);
  });

  it('mapea 400 INVALID_CUIT_FORMAT con su lista de campos', async () => {
    mockedPut.mockRejectedValueOnce(
      axiosError(400, {
        code: 'INVALID_CUIT_FORMAT',
        message: 'CUIT inválido',
        fields: [{ field: 'holderCuit', message: 'El CUIT ingresado no es válido.' }],
      }),
    );

    const error = await rejection(bankAccountRealService.updateBankAccount(request));

    expect(error.code).toBe('INVALID_CUIT_FORMAT');
    expect(error.fields).toEqual([{ field: 'holderCuit', message: 'El CUIT ingresado no es válido.' }]);
  });

  it('mapea 400 CUIT_DNI_MISMATCH con el mensaje del campo holderCuit', async () => {
    mockedPut.mockRejectedValueOnce(
      axiosError(400, {
        code: 'CUIT_DNI_MISMATCH',
        message: 'El CUIT ingresado no corresponde al DNI del titular de la cuenta',
        fields: [{ field: 'holderCuit', message: 'El CUIT ingresado no corresponde al DNI del titular de la cuenta' }],
      }),
    );

    const error = await rejection(bankAccountRealService.updateBankAccount(request));

    expect(error.code).toBe('CUIT_DNI_MISMATCH');
    expect(error.fields).toEqual([{ field: 'holderCuit', message: 'El CUIT ingresado no corresponde al DNI del titular de la cuenta' }]);
  });

  it('mapea 409 PROFESSIONAL_DNI_REQUIRED', async () => {
    mockedPut.mockRejectedValueOnce(
      axiosError(409, {
        code: 'PROFESSIONAL_DNI_REQUIRED',
        message: 'Registrá tu DNI en tu perfil antes de vincular una cuenta bancaria.',
        fields: [],
      }),
    );

    const error = await rejection(bankAccountRealService.updateBankAccount(request));

    expect(error.code).toBe('PROFESSIONAL_DNI_REQUIRED');
    expect(error.statusCode).toBe(409);
  });

  it('mapea 400 INVALID_BANK_ACCOUNT_FORMAT con el campo accountIdentifier', async () => {
    mockedPut.mockRejectedValueOnce(
      axiosError(400, {
        code: 'INVALID_BANK_ACCOUNT_FORMAT',
        message: 'CBU inválido',
        fields: [{ field: 'accountIdentifier', message: 'El CBU debe tener 22 dígitos.' }],
      }),
    );

    const error = await rejection(bankAccountRealService.updateBankAccount(request));

    expect(error.code).toBe('INVALID_BANK_ACCOUNT_FORMAT');
    expect(error.fields[0].field).toBe('accountIdentifier');
  });

  it('mapea 400 VALIDATION_ERROR con varios campos', async () => {
    const fields = [
      { field: 'holderName', message: 'Debe tener entre 2 y 150 caracteres' },
      { field: 'holderCuit', message: 'Obligatorio' },
    ];
    mockedPut.mockRejectedValueOnce(axiosError(400, { code: 'VALIDATION_ERROR', message: 'x', fields }));

    const error = await rejection(bankAccountRealService.updateBankAccount(request));

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.fields).toEqual(fields);
  });

  it('mapea 403 sin perfil, 500 y red', async () => {
    mockedPut.mockRejectedValueOnce(axiosError(403, { code: 'PROFESSIONAL_PROFILE_NOT_FOUND', message: 'x', fields: [] }));
    expect((await rejection(bankAccountRealService.updateBankAccount(request))).code).toBe('PROFESSIONAL_PROFILE_NOT_FOUND');

    mockedPut.mockRejectedValueOnce(axiosError(500, {}));
    expect((await rejection(bankAccountRealService.updateBankAccount(request))).code).toBe('SERVER_ERROR');

    mockedPut.mockRejectedValueOnce(axiosError());
    expect((await rejection(bankAccountRealService.updateBankAccount(request))).isNetworkError).toBe(true);
  });
});
