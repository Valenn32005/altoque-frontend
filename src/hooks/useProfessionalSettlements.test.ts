import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bankAccountService } from '../services/bankAccountService';
import { settlementService } from '../services/settlementService';
import { BankAccountApiError, type ProfessionalBankAccount } from '../types/bankAccount';
import {
  SettlementApiError,
  type PagedProfessionalSettlementsResponse,
  type ProfessionalSettlementItem,
} from '../types/settlement';
import { SETTLEMENTS_PAGE_SIZE, useProfessionalSettlements } from './useProfessionalSettlements';

vi.mock('../services/settlementService', () => ({
  settlementService: { listSettlements: vi.fn() },
}));
vi.mock('../services/bankAccountService', () => ({
  bankAccountService: { getBankAccount: vi.fn() },
}));

const mockedList = vi.mocked(settlementService.listSettlements);
const mockedAccount = vi.mocked(bankAccountService.getBankAccount);

const account: ProfessionalBankAccount = {
  accountType: 'CBU',
  accountIdentifier: '0170099220000067894512',
  holderName: 'Carlos',
  holderCuit: '20-******45-3',
  isVerified: true,
  updatedAt: '2026-11-08T16:00:00Z',
};

function item(overrides: Partial<ProfessionalSettlementItem> = {}): ProfessionalSettlementItem {
  return {
    id: 1,
    paymentId: 101,
    serviceRequestId: 45,
    serviceRequestTitle: 'Servicio',
    grossAmount: 15000,
    commissionRate: 0.1,
    commissionAmount: 1500,
    netAmount: 13500,
    directChargeAmount: null,
    totalCollectedAmount: 13500,
    status: 'TRANSFERRED',
    destinationAccountType: 'CBU',
    destinationAccountIdentifier: '0170099220000067894512',
    transferReference: 'SIM-TRF-1',
    transferredAt: '2026-11-10T12:00:00Z',
    createdAt: '2026-11-10T12:00:00Z',
    ...overrides,
  };
}

function pageOf(content: readonly ProfessionalSettlementItem[], page = 0, totalPages = 1, totalElements = content.length): PagedProfessionalSettlementsResponse {
  return { content, page, size: SETTLEMENTS_PAGE_SIZE, totalElements, totalPages };
}

const pendingItem = item({
  id: 2,
  status: 'PENDING_TRANSFER',
  destinationAccountType: null,
  destinationAccountIdentifier: null,
  transferReference: null,
  transferredAt: null,
});

beforeEach(() => {
  vi.clearAllMocks();
  mockedAccount.mockResolvedValue(account);
});

describe('useProfessionalSettlements', () => {
  it('carga la primera página con tamaño 10', async () => {
    mockedList.mockResolvedValueOnce(pageOf([item()]));
    const { result } = renderHook(() => useProfessionalSettlements());

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(mockedList).toHaveBeenCalledWith({ page: 0, size: 10 });
    expect(result.current.data?.content).toHaveLength(1);
    expect(result.current.hasPendingTransfer).toBe(false);
    expect(result.current.pendingOnPage).toBe(0);
  });

  it('detecta liquidaciones PENDING_TRANSFER en la página cargada', async () => {
    mockedList.mockResolvedValueOnce(pageOf([item(), pendingItem]));
    const { result } = renderHook(() => useProfessionalSettlements());

    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.pendingOnPage).toBe(1);
    expect(result.current.hasPendingTransfer).toBe(true);
  });

  it('sin cuenta vinculada y con liquidaciones hay fondos pendientes aunque estén en otra página', async () => {
    mockedAccount.mockResolvedValue(null);
    mockedList.mockResolvedValueOnce(pageOf([item()], 0, 2, 11));
    const { result } = renderHook(() => useProfessionalSettlements());

    await waitFor(() => expect(result.current.hasPendingTransfer).toBe(true));
    expect(result.current.pendingOnPage).toBe(0);
  });

  it('sin cuenta pero sin liquidaciones no hay fondos pendientes', async () => {
    mockedAccount.mockResolvedValue(null);
    mockedList.mockResolvedValueOnce(pageOf([]));
    const { result } = renderHook(() => useProfessionalSettlements());

    await waitFor(() => expect(result.current.status).toBe('success'));
    await waitFor(() => expect(mockedAccount).toHaveBeenCalled());
    expect(result.current.hasPendingTransfer).toBe(false);
  });

  it('si falla la consulta de la cuenta no bloquea la lista', async () => {
    mockedAccount.mockRejectedValue(new BankAccountApiError('sin red', 'NETWORK_ERROR', undefined, true));
    mockedList.mockResolvedValueOnce(pageOf([item()]));
    const { result } = renderHook(() => useProfessionalSettlements());

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.hasPendingTransfer).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('pagina y no baja de la página 0', async () => {
    mockedList
      .mockResolvedValueOnce(pageOf([item()], 0, 2))
      .mockResolvedValueOnce(pageOf([item({ id: 9 })], 1, 2))
      .mockResolvedValueOnce(pageOf([item()], 0, 2));
    const { result } = renderHook(() => useProfessionalSettlements());
    await waitFor(() => expect(result.current.status).toBe('success'));

    act(() => result.current.setPage(1));
    await waitFor(() => expect(result.current.data?.page).toBe(1));
    expect(mockedList).toHaveBeenLastCalledWith({ page: 1, size: 10 });

    act(() => result.current.setPage(-3));
    await waitFor(() => expect(result.current.page).toBe(0));
  });

  it('error con reintento por reload', async () => {
    mockedList
      .mockRejectedValueOnce(new SettlementApiError('sin red', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(pageOf([item()]));
    const { result } = renderHook(() => useProfessionalSettlements());

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error?.isNetworkError).toBe(true);
    expect(result.current.hasPendingTransfer).toBe(false);

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.status).toBe('success'));
  });
});
