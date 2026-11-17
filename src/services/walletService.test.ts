import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { walletRealService } from './walletService';
import { PaymentApiError } from '../types/payment';

vi.mock('./apiClient', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);

const wallet = { balance: 12345.67, currency: 'ARS' };

beforeEach(() => vi.clearAllMocks());

describe('walletRealService', () => {
  it('consulta la billetera propia y valida el DTO recibido', async () => {
    mockedGet.mockResolvedValueOnce({ data: wallet } as never);

    await expect(walletRealService.getWallet()).resolves.toEqual(wallet);
    expect(mockedGet).toHaveBeenCalledWith('/api/v1/clients/me/wallet');
  });

  it('recarga enviando solo amount y retorna el saldo que informa el servidor', async () => {
    const serverBalance = { balance: 9876.54, currency: 'ARS' };
    mockedPost.mockResolvedValueOnce({ data: serverBalance } as never);

    await expect(walletRealService.topUp(5000)).resolves.toEqual(serverBalance);
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/clients/me/wallet/topups', { amount: 5000 });
    expect(mockedPost.mock.calls[0][1]).toEqual({ amount: 5000 });
  });

  it.each([1.1, 100.1, 0.07, 1234.56])('recarga %s sin rechazarlo por aritmética flotante', async (amount) => {
    mockedPost.mockResolvedValueOnce({ data: wallet } as never);
    await expect(walletRealService.topUp(amount)).resolves.toEqual(wallet);
    expect(mockedPost.mock.calls[0][1]).toEqual({ amount });
  });

  it.each([0, -5, 0.001, 100.001, Number.NaN])('rechaza %s en el cliente sin llamar al servidor', async (amount) => {
    await expect(walletRealService.topUp(amount)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('mapea el 401 y el error de recarga del backend', async () => {
    mockedGet.mockRejectedValueOnce(Object.assign(new Error('Unauthorized'), {
      isAxiosError: true,
      response: { status: 401, data: { code: 'UNAUTHORIZED', message: 'Sesión vencida' } },
    }));
    await expect(walletRealService.getWallet()).rejects.toMatchObject({
      code: 'UNAUTHORIZED', statusCode: 401,
    });

    mockedPost.mockRejectedValueOnce(Object.assign(new Error('Balance limit'), {
      isAxiosError: true,
      response: {
        status: 409,
        data: { code: 'WALLET_BALANCE_LIMIT_EXCEEDED', message: 'Tope excedido' },
      },
    }));
    await expect(walletRealService.topUp(5000)).rejects.toMatchObject({
      code: 'WALLET_BALANCE_LIMIT_EXCEEDED', statusCode: 409,
    });
  });

  it('rechaza una respuesta incompleta sin inventar saldo', async () => {
    mockedGet.mockResolvedValueOnce({ data: { currency: 'ARS' } } as never);
    await expect(walletRealService.getWallet()).rejects.toBeInstanceOf(PaymentApiError);
  });

  it('el profesional usa su propia billetera (saldo y recargas)', async () => {
    mockedGet.mockResolvedValue({ data: { balance: 100, currency: 'ARS' } });
    mockedPost.mockResolvedValue({ data: { balance: 5100, currency: 'ARS' } });

    await walletRealService.getWallet('PROFESSIONAL');
    await walletRealService.topUp(5000, 'PROFESSIONAL');

    expect(mockedGet).toHaveBeenCalledWith('/api/v1/professionals/me/wallet');
    expect(mockedPost).toHaveBeenCalledWith('/api/v1/professionals/me/wallet/topups', { amount: 5000 });
  });
});
