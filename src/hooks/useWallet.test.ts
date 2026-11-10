import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentApiError } from '../types/payment';
import type { WalletResponse } from '../types/wallet';
import { useWallet } from './useWallet';

const mocks = vi.hoisted(() => ({ getWallet: vi.fn(), topUp: vi.fn(), logout: vi.fn() }));

vi.mock('../services/walletService', () => ({
  walletService: { getWallet: mocks.getWallet, topUp: mocks.topUp },
}));
vi.mock('./useAuth', () => ({ useAuth: () => ({ logout: mocks.logout }) }));

const initialWallet: WalletResponse = { balance: 5000, currency: 'ARS' };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getWallet.mockResolvedValue(initialWallet);
});

describe('useWallet', () => {
  it('carga el saldo desde el servicio y expone el estado de carga', async () => {
    const { result } = renderHook(() => useWallet());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.wallet).toEqual(initialWallet);
  });

  it('conserva el error y permite reintentar la carga', async () => {
    mocks.getWallet
      .mockRejectedValueOnce(new PaymentApiError('No se pudo cargar', 'SERVER_ERROR', 500))
      .mockResolvedValueOnce({ balance: 100, currency: 'ARS' });
    const { result } = renderHook(() => useWallet());

    await waitFor(() => expect(result.current.status).toBe('error'));
    await act(async () => result.current.reload());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.wallet?.balance).toBe(100);
  });

  it('cierra la sesión ante 401 durante la carga o la recarga', async () => {
    mocks.getWallet.mockRejectedValueOnce(new PaymentApiError('Sesión vencida', 'UNAUTHORIZED', 401));
    const { result } = renderHook(() => useWallet());
    await waitFor(() => expect(mocks.logout).toHaveBeenCalledTimes(1));

    mocks.topUp.mockRejectedValueOnce(new PaymentApiError('Sesión vencida', 'UNAUTHORIZED', 401));
    await act(async () => result.current.topUp(5000));
    expect(mocks.logout).toHaveBeenCalledTimes(2);
  });

  it('usa la respuesta del servidor tras recargar sin calcular el balance en el cliente', async () => {
    const serverWallet = { balance: 4321.09, currency: 'ARS' };
    mocks.topUp.mockResolvedValueOnce(serverWallet);
    const { result } = renderHook(() => useWallet());
    await waitFor(() => expect(result.current.status).toBe('success'));

    await act(async () => result.current.topUp(5000));
    expect(mocks.topUp).toHaveBeenCalledWith(5000);
    expect(result.current.wallet).toEqual(serverWallet);
  });

  it('ignora una segunda recarga mientras la primera está pendiente', async () => {
    let resolveTopUp: (value: WalletResponse) => void = () => undefined;
    mocks.topUp.mockReturnValueOnce(new Promise<WalletResponse>((resolve) => { resolveTopUp = resolve; }));
    const { result } = renderHook(() => useWallet());
    await waitFor(() => expect(result.current.status).toBe('success'));

    let first: Promise<WalletResponse | null> = Promise.resolve(null);
    act(() => { first = result.current.topUp(5000); });
    await act(async () => result.current.topUp(10000));
    expect(mocks.topUp).toHaveBeenCalledTimes(1);

    await act(async () => resolveTopUp({ balance: 7500, currency: 'ARS' }));
    await act(async () => first);
    expect(result.current.wallet?.balance).toBe(7500);
  });

  it('no actualiza estado cuando la respuesta llega después del desmontaje', async () => {
    let resolveWallet: (value: WalletResponse) => void = () => undefined;
    mocks.getWallet.mockReturnValueOnce(new Promise<WalletResponse>((resolve) => { resolveWallet = resolve; }));
    const { unmount } = renderHook(() => useWallet());
    unmount();
    await act(async () => resolveWallet({ balance: 900, currency: 'ARS' }));
    expect(mocks.logout).not.toHaveBeenCalled();
  });
});
