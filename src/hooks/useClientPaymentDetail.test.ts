import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { paymentService } from '../services/paymentService';
import { PaymentApiError, type ClientPaymentDetail } from '../types/payment';
import { useClientPaymentDetail } from './useClientPaymentDetail';

vi.mock('../services/paymentService', () => ({
  paymentService: { getClientPaymentDetail: vi.fn() },
}));

const mockedDetail = vi.mocked(paymentService.getClientPaymentDetail);

const detail: ClientPaymentDetail = {
  id: 101,
  serviceRequestId: 45,
  serviceRequestTitle: 'Arreglo eléctrico',
  quotationId: 12,
  professionalId: 3,
  professionalName: 'Carlos',
  grossAmount: 15000,
  commissionAmount: 1500,
  netAmount: 13500,
  status: 'PENDING_RELEASE',
  paymentMethodCode: 'APRO',
  receiptNumber: 'AT-2026-000001',
  hasOpenDispute: false,
  retainedAt: '2026-11-08T13:00:00Z',
  serviceCompletedAt: '2026-11-09T13:00:00Z',
  releaseDueAt: '2026-11-11T13:00:00Z',
  creditedAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useClientPaymentDetail', () => {
  it('carga el detalle por id', async () => {
    mockedDetail.mockResolvedValueOnce(detail);
    const { result } = renderHook(() => useClientPaymentDetail(101));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(mockedDetail).toHaveBeenCalledWith(101);
    expect(result.current.payment?.receiptNumber).toBe('AT-2026-000001');
  });

  it('un pago ajeno o inexistente (404) queda como RESOURCE_NOT_FOUND', async () => {
    mockedDetail.mockRejectedValueOnce(new PaymentApiError('no existe', 'RESOURCE_NOT_FOUND', 404));
    const { result } = renderHook(() => useClientPaymentDetail(999));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error?.code).toBe('RESOURCE_NOT_FOUND');
    expect(result.current.payment).toBeNull();
  });

  it('un id inválido es "no encontrado" sin llamar a la API', () => {
    const { result } = renderHook(() => useClientPaymentDetail(null));

    expect(result.current.status).toBe('error');
    expect(result.current.error?.code).toBe('RESOURCE_NOT_FOUND');
    expect(mockedDetail).not.toHaveBeenCalled();
  });

  it('error de red y reintento con reload', async () => {
    mockedDetail
      .mockRejectedValueOnce(new PaymentApiError('sin red', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(detail);
    const { result } = renderHook(() => useClientPaymentDetail(101));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error?.code).toBe('NETWORK_ERROR');

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.status).toBe('success'));
  });

  it('recarga al cambiar el id', async () => {
    mockedDetail.mockResolvedValue(detail);
    const { result, rerender } = renderHook(({ id }) => useClientPaymentDetail(id), {
      initialProps: { id: 101 as number | null },
    });
    await waitFor(() => expect(result.current.status).toBe('success'));

    rerender({ id: 102 });
    await waitFor(() => expect(mockedDetail).toHaveBeenLastCalledWith(102));
  });
});
