import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { paymentService } from '../services/paymentService';
import { PaymentApiError, type PagedClientPaymentsResponse } from '../types/payment';
import { CLIENT_PAYMENTS_PAGE_SIZE, useClientPayments } from './useClientPayments';

vi.mock('../services/paymentService', () => ({
  paymentService: { listClientPayments: vi.fn() },
}));

const mockedList = vi.mocked(paymentService.listClientPayments);

function pageOf(page: number, totalPages = 3): PagedClientPaymentsResponse {
  return {
    content: [
      {
        id: page + 1,
        serviceRequestId: 45,
        serviceRequestTitle: `Servicio ${page}`,
        professionalId: 3,
        professionalName: 'Carlos',
        grossAmount: 15000,
        status: 'RETAINED',
        receiptNumber: `AT-2026-00000${page + 1}`,
        retainedAt: '2026-11-08T13:00:00Z',
      },
    ],
    page,
    size: CLIENT_PAYMENTS_PAGE_SIZE,
    totalElements: totalPages * CLIENT_PAYMENTS_PAGE_SIZE,
    totalPages,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useClientPayments', () => {
  it('carga la primera página con tamaño 10 y pasa a success', async () => {
    mockedList.mockResolvedValueOnce(pageOf(0));
    const { result } = renderHook(() => useClientPayments());

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(mockedList).toHaveBeenCalledWith({ page: 0, size: 10 });
    expect(result.current.data?.content).toHaveLength(1);
    expect(result.current.error).toBeNull();
  });

  it('pagina: pide la página siguiente y vuelve a la anterior sin bajar de 0', async () => {
    mockedList.mockResolvedValueOnce(pageOf(0)).mockResolvedValueOnce(pageOf(1)).mockResolvedValueOnce(pageOf(0));
    const { result } = renderHook(() => useClientPayments());
    await waitFor(() => expect(result.current.status).toBe('success'));

    act(() => result.current.setPage(1));
    await waitFor(() => expect(result.current.data?.page).toBe(1));
    expect(mockedList).toHaveBeenLastCalledWith({ page: 1, size: 10 });

    act(() => result.current.setPage(-5));
    await waitFor(() => expect(result.current.page).toBe(0));
    await waitFor(() => expect(result.current.data?.page).toBe(0));
  });

  it('pasa a error con el mensaje y permite reintentar con reload', async () => {
    mockedList
      .mockRejectedValueOnce(new PaymentApiError('No pudimos conectar', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(pageOf(0));
    const { result } = renderHook(() => useClientPayments());

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toMatchObject({ code: 'NETWORK_ERROR', isNetworkError: true });

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.error).toBeNull();
  });

  it('acepta un listado vacío', async () => {
    mockedList.mockResolvedValueOnce({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 });
    const { result } = renderHook(() => useClientPayments());

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.data?.content).toEqual([]);
  });

  it('descarta la respuesta de una página vieja si el usuario ya cambió de página', async () => {
    let resolveFirst: (value: PagedClientPaymentsResponse) => void = () => undefined;
    mockedList
      .mockReturnValueOnce(
        new Promise<PagedClientPaymentsResponse>((resolve) => {
          resolveFirst = resolve;
        }),
      )
      .mockResolvedValueOnce(pageOf(1));
    const { result } = renderHook(() => useClientPayments());

    act(() => result.current.setPage(1));
    await waitFor(() => expect(result.current.data?.page).toBe(1));

    await act(async () => {
      resolveFirst(pageOf(0));
    });
    expect(result.current.data?.page).toBe(1);
  });
});
