import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useClientQuotations } from './useClientQuotations';
import { quotationService } from '../services/quotationService';
import type { QuotationSummary } from '../types/quotation';
import { QuotationApiError } from '../types/quotation';

vi.mock('../services/quotationService', () => ({
  quotationService: {
    listForRequest: vi.fn(),
  },
}));

const mockedList = vi.mocked(quotationService.listForRequest);

const quotation: QuotationSummary = {
  id: 42,
  professionalId: '00000000-0000-0000-0000-000000000042',
  professionalName: 'Juan García',
  professionalImageUrl: null,
  amount: 15000,
  estimatedMinutes: 120,
  note: 'Materiales incluidos',
  distanceKm: 2.4,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
};

describe('useClientQuotations (US 19C)', () => {
  beforeEach(() => {
    mockedList.mockReset();
  });

  it('carga los presupuestos recibidos con su distancia', async () => {
    mockedList.mockResolvedValueOnce([quotation]);

    const { result } = renderHook(() => useClientQuotations(2003));

    expect(result.current.status).toBe('loading');

    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.quotations).toEqual([quotation]);
    expect(result.current.error).toBeNull();
    expect(mockedList).toHaveBeenCalledWith(2003);
  });

  it('expone el error de la API y permite reintentar', async () => {
    mockedList.mockRejectedValueOnce(
      new QuotationApiError('Sin conexión', 'NETWORK_ERROR', undefined, true),
    );

    const { result } = renderHook(() => useClientQuotations(2003));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error?.code).toBe('NETWORK_ERROR');
    expect(result.current.quotations).toEqual([]);

    mockedList.mockResolvedValueOnce([quotation]);
    act(() => result.current.reload());

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.quotations).toEqual([quotation]);
  });

  it('queda idle cuando el id de la solicitud es inválido', async () => {
    const { result } = renderHook(() => useClientQuotations(null));

    expect(result.current.status).toBe('idle');
    expect(result.current.quotations).toEqual([]);
    expect(mockedList).not.toHaveBeenCalled();
  });

  it('vuelve a consultar al cambiar la solicitud', async () => {
    mockedList.mockResolvedValue([quotation]);

    const { result, rerender } = renderHook(
      ({ id }: { id: number }) => useClientQuotations(id),
      { initialProps: { id: 2003 } },
    );

    await waitFor(() => expect(result.current.status).toBe('success'));
    rerender({ id: 2004 });

    await waitFor(() => expect(mockedList).toHaveBeenCalledWith(2004));
  });
});
