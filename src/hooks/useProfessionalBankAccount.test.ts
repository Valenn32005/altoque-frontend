import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bankAccountService } from '../services/bankAccountService';
import {
  BankAccountApiError,
  type ProfessionalBankAccount,
  type SaveBankAccountRequest,
} from '../types/bankAccount';
import { useProfessionalBankAccount } from './useProfessionalBankAccount';

vi.mock('../services/bankAccountService', () => ({
  bankAccountService: { getBankAccount: vi.fn(), updateBankAccount: vi.fn() },
}));

const mockedGet = vi.mocked(bankAccountService.getBankAccount);
const mockedUpdate = vi.mocked(bankAccountService.updateBankAccount);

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

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useProfessionalBankAccount', () => {
  it('carga la cuenta existente con el CUIT enmascarado', async () => {
    mockedGet.mockResolvedValueOnce(account);
    const { result } = renderHook(() => useProfessionalBankAccount());

    expect(result.current.loadStatus).toBe('loading');
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));

    expect(result.current.account).toEqual(account);
    expect(result.current.account?.holderCuit).toBe('20-******45-3');
  });

  it('el 204 sin cuenta queda como ready con account null', async () => {
    mockedGet.mockResolvedValueOnce(null);
    const { result } = renderHook(() => useProfessionalBankAccount());

    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));
    expect(result.current.account).toBeNull();
    expect(result.current.loadError).toBeNull();
  });

  it('403 PROFESSIONAL_PROFILE_NOT_FOUND queda como error con su código', async () => {
    mockedGet.mockRejectedValueOnce(new BankAccountApiError('sin perfil', 'PROFESSIONAL_PROFILE_NOT_FOUND', 403));
    const { result } = renderHook(() => useProfessionalBankAccount());

    await waitFor(() => expect(result.current.loadStatus).toBe('error'));
    expect(result.current.loadError?.code).toBe('PROFESSIONAL_PROFILE_NOT_FOUND');
  });

  it('error de red y reintento con reload', async () => {
    mockedGet
      .mockRejectedValueOnce(new BankAccountApiError('sin red', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(account);
    const { result } = renderHook(() => useProfessionalBankAccount());

    await waitFor(() => expect(result.current.loadStatus).toBe('error'));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));
  });

  it('guarda, actualiza la cuenta con el CUIT enmascarado y expone transferredPendingCount', async () => {
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockResolvedValueOnce({ ...account, transferredPendingCount: 2 });
    const { result } = renderHook(() => useProfessionalBankAccount());
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));

    await act(async () => {
      await result.current.save(request);
    });

    expect(mockedUpdate).toHaveBeenCalledWith(request);
    expect(result.current.saveStatus).toBe('success');
    expect(result.current.transferredPendingCount).toBe(2);
    expect(result.current.account).toEqual(account);
    expect(result.current.account).not.toHaveProperty('transferredPendingCount');
  });

  it('un error de campo del backend queda en saveError con su lista de fields', async () => {
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockRejectedValueOnce(
      new BankAccountApiError('CUIT inválido', 'INVALID_CUIT_FORMAT', 400, false, [
        { field: 'holderCuit', message: 'El CUIT ingresado no es válido.' },
      ]),
    );
    const { result } = renderHook(() => useProfessionalBankAccount());
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));

    let saved = account as unknown;
    await act(async () => {
      saved = await result.current.save(request);
    });

    expect(saved).toBeNull();
    expect(result.current.saveStatus).toBe('error');
    expect(result.current.saveError?.code).toBe('INVALID_CUIT_FORMAT');
    expect(result.current.saveError?.fields).toEqual([{ field: 'holderCuit', message: 'El CUIT ingresado no es válido.' }]);
    expect(result.current.account).toBeNull();
  });

  it('ignora un segundo guardado mientras hay uno en curso', async () => {
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockReturnValueOnce(new Promise(() => undefined));
    const { result } = renderHook(() => useProfessionalBankAccount());
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));

    act(() => {
      void result.current.save(request);
    });
    let second: unknown = account;
    await act(async () => {
      second = await result.current.save(request);
    });

    expect(second).toBeNull();
    expect(mockedUpdate).toHaveBeenCalledTimes(1);
    expect(result.current.saveStatus).toBe('saving');
  });

  it('resetSave limpia el resultado del guardado', async () => {
    mockedGet.mockResolvedValueOnce(null);
    mockedUpdate.mockResolvedValueOnce({ ...account, transferredPendingCount: 0 });
    const { result } = renderHook(() => useProfessionalBankAccount());
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));
    await act(async () => {
      await result.current.save(request);
    });

    act(() => result.current.resetSave());

    expect(result.current.saveStatus).toBe('idle');
    expect(result.current.transferredPendingCount).toBeNull();
    expect(result.current.saveError).toBeNull();
  });
});
